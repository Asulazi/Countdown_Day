/**
 * 全局状态与派生计算（简易 store，不引入 pinia）
 */
import { reactive, computed, watch } from 'vue'
import { db, getSettings, getOverrides, getAllCategories, ensureDefaultCategories, setSetting, getDayNotes, setDayNote as dbSetDayNote } from './db/index.js'
import { WorkdayCalendar } from './lib/workday.js'
import { loadHolidayYear, holidayYearsToLoad, getBundledYears, clearHolidayCache } from './lib/holidays.js'
import { resolveOccurrence } from './lib/repeat.js'
import { todayKey, addDays, diffDays } from './lib/date.js'

export const store = reactive({
  ready: false,
  today: todayKey(),
  events: [],
  categories: [],
  overrides: {},
  dayNotes: {}, // { [date]: note } 工作日日历的按日备注
  holidays: {},
  holidayStatus: {}, // { [year]: 'bundled' | 'online' | 'cache' | 'missing' }
  holidayChecking: false,
  settings: { theme: 'auto', weekStartsOn: 1, defaultCountMode: 'both' },
  toast: '',
  _toastTimer: null
})

/** 每分钟刷新一次 today（跨天时自动更新所有倒数） */
setInterval(() => {
  const t = todayKey()
  if (t !== store.today) store.today = t
}, 30_000)

export function showToast(msg, ms = 2200) {
  store.toast = msg
  clearTimeout(store._toastTimer)
  store._toastTimer = setTimeout(() => {
    store.toast = ''
  }, ms)
}

export const calendar = computed(() => new WorkdayCalendar({ holidays: store.holidays, overrides: store.overrides }))

/**
 * 预加载节假日：内置清单全部年份（历史年份）∪ 当前年 -1 ～ 当前年 +4（未来 5 年）
 * （国务院通常当年 11-12 月才公布次年安排，未公布的年份会尝试在线兜底，
 *   拿不到就按周一至周五估算并提示）
 */
export async function refreshHolidays({ force = false } = {}) {
  const years = await holidayYearsToLoad(store.today)
  const bundled = await getBundledYears()
  const entries = await Promise.all(years.map((y) => loadHolidayYear(y, { force })))
  const merged = {}
  const status = {}
  for (const entry of entries) {
    const y = Number(entry.year)
    merged[String(y)] = entry
    // 安装包里已有的年份，无论这次是从哪级拿到的，对外都显示「已内置」
    if (entry.missing) status[String(y)] = 'missing'
    else if (bundled.includes(y)) status[String(y)] = 'bundled'
    else status[String(y)] = entry.from || 'cache'
  }
  store.holidays = merged
  store.holidayStatus = status
}

/** 手动「检查更新」：清掉内存缓存，重新走 本地 → 缓存 → 在线 */
export async function checkHolidayUpdates() {
  if (store.holidayChecking) return { updated: 0, still: [] }
  store.holidayChecking = true
  try {
    clearHolidayCache()
    await refreshHolidays({ force: true })
    const got = Object.entries(store.holidayStatus).filter(([, s]) => s !== 'missing').length
    return { updated: got, still: Object.entries(store.holidayStatus).filter(([, s]) => s === 'missing').map(([y]) => y) }
  } finally {
    store.holidayChecking = false
  }
}

export async function initStore() {
  await ensureDefaultCategories()
  const [events, categories, overrides, settings, dayNotes] = await Promise.all([
    db.events.toArray(),
    getAllCategories(),
    getOverrides(),
    getSettings(),
    getDayNotes()
  ])
  store.events = events
  store.categories = categories
  store.overrides = overrides
  store.settings = settings
  store.dayNotes = dayNotes
  applyThemeFromSettings()
  await refreshHolidays()
  store.ready = true
}

export async function reloadEvents() {
  store.events = await db.events.toArray()
}

export async function reloadOverrides() {
  store.overrides = await getOverrides()
}

/** 写入某天的日历备注（空字符串 = 删除） */
export async function saveDayNote(date, note) {
  await dbSetDayNote(date, note)
  const next = { ...store.dayNotes }
  if (note) next[date] = note
  else delete next[date]
  store.dayNotes = next
}

export async function updateSetting(key, value) {
  store.settings[key] = value
  await setSetting(key, value)
  if (key === 'theme') applyThemeFromSettings()
}

function applyThemeFromSettings() {
  const theme = store.settings.theme || 'auto'
  localStorage.setItem('countdown-theme', theme)
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  const dark = theme === 'dark' || (theme === 'auto' && prefersDark)
  document.documentElement.classList.toggle('dark', dark)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', dark ? '#15161a' : '#f7f5f0')
}

/** 计算单个事件的展示信息 */
export function computeEvent(event, today = store.today) {
  const occ = resolveOccurrence(event, today)
  if (!occ) return null
  const natural = occ.days
  let workdays = null
  let estimated = false
  if (event.countMode !== 'natural' || event.showWorkday) {
    const cov = calendar.value.coverage(today, occ.target)
    estimated = !cov.complete
    workdays = calendar.value.countWorkdaysSigned(today, occ.target)
  }
  // 目标日是否工作日
  const targetIsWorkday = calendar.value.isWorkday(occ.target)
  // 顺延后的目标（仅工作日模式有意义）
  let adjustedTarget = occ.target
  if (event.adjustToWorkday && !targetIsWorkday && natural >= 0) {
    adjustedTarget = calendar.value.nextWorkday(occ.target, { includeToday: false })
  }
  let adjustedWorkdays = workdays
  if (event.adjustToWorkday && adjustedTarget !== occ.target) {
    adjustedWorkdays = calendar.value.countWorkdaysSigned(today, adjustedTarget)
  }
  const mainMode = event.countMode || store.settings.defaultCountMode || 'both'
  return {
    ...occ,
    natural,
    workdays,
    adjustedWorkdays,
    adjustedTarget,
    estimated,
    targetIsWorkday,
    mainMode,
    absNatural: Math.abs(natural),
    absWorkdays: Math.abs(workdays ?? 0),
    // 主数字：按事件设置优先
    primaryNumber: mainMode === 'workday' ? Math.abs(adjustedWorkdays ?? workdays ?? 0) : Math.abs(natural),
    primaryIsWorkday: mainMode === 'workday'
  }
}

export const computedEvents = computed(() => {
  const list = store.events.filter((e) => !e.archived && !e.hidden).map((e) => ({ event: e, info: computeEvent(e) })).filter((x) => x.info)
  return list
})

/** 已隐藏事件（不计入首页列表与统计，单独入口查看） */
export const hiddenEvents = computed(() => {
  return store.events.filter((e) => e.hidden && !e.archived).map((e) => ({ event: e, info: computeEvent(e) })).filter((x) => x.info)
})

/** 已归档事件（同样带计算信息，便于归档列表展示天数） */
export const archivedEvents = computed(() => {
  return store.events.filter((e) => e.archived).map((e) => ({ event: e, info: computeEvent(e) })).filter((x) => x.info)
})

/** 列表排序：置顶 > 未来按天数升序 > 过去按天数降序（最近的过去排前） */
export function sortEvents(list, mode = 'default') {
  const arr = [...list]
  const pinned = (x) => (x.event.pinned ? 1 : 0)
  if (mode === 'default') {
    arr.sort((a, b) => {
      if (pinned(a) !== pinned(b)) return pinned(b) - pinned(a)
      const af = a.info.natural >= 0
      const bf = b.info.natural >= 0
      if (af && bf) return a.info.natural - b.info.natural || (b.event.sort || 0) - (a.event.sort || 0)
      if (!af && !bf) return b.info.natural - a.info.natural || (b.event.sort || 0) - (a.event.sort || 0)
      return af ? -1 : 1
    })
  } else if (mode === 'created') {
    arr.sort((a, b) => (pinned(b) - pinned(a)) || (b.event.createdAt || 0) - (a.event.createdAt || 0))
  } else if (mode === 'workday') {
    arr.sort((a, b) => {
      if (pinned(a) !== pinned(b)) return pinned(b) - pinned(a)
      const aw = a.info.workdays ?? 0
      const bw = b.info.workdays ?? 0
      const af = aw >= 0
      const bf = bw >= 0
      if (af && bf) return aw - bw
      if (!af && !bf) return bw - aw
      return af ? -1 : 1
    })
  } else if (mode === 'name') {
    arr.sort((a, b) => (pinned(b) - pinned(a)) || String(a.event.title).localeCompare(String(b.event.title), 'zh'))
  }
  return arr
}

export function categoryOf(event) {
  return store.categories.find((c) => c.key === event.category) || store.categories.find((c) => c.key === 'other') || { name: '其他', icon: 'tag', color: '#8d99ae' }
}

/** 导出备份 */
export async function exportBackup() {
  const [events, categories, overrides, settings, dayNotes] = await Promise.all([
    db.events.toArray(),
    db.categories.toArray(),
    db.overrides.toArray(),
    db.settings.toArray(),
    db.dayNotes.toArray()
  ])
  return {
    app: 'countdown-day',
    version: 1,
    exportedAt: new Date().toISOString(),
    events,
    categories,
    overrides,
    settings,
    dayNotes
  }
}

/** 导入备份（合并策略：同 id 更新，无 id 新增） */
export async function importBackup(data, { replace = false } = {}) {
  if (!data || data.app !== 'countdown-day' || !Array.isArray(data.events)) {
    throw new Error('不是有效的倒数日备份文件')
  }
  await db.transaction('rw', db.events, db.categories, db.overrides, db.settings, db.dayNotes, async () => {
    if (replace) {
      await db.events.clear()
      await db.categories.clear()
      await db.overrides.clear()
      await db.settings.clear()
      await db.dayNotes.clear()
    }
    if (Array.isArray(data.events)) for (const e of data.events) await db.events.put({ ...e })
    if (Array.isArray(data.categories)) for (const c of data.categories) await db.categories.put({ ...c })
    if (Array.isArray(data.overrides)) for (const o of data.overrides) await db.overrides.put({ ...o })
    if (Array.isArray(data.settings)) for (const s of data.settings) await db.settings.put({ ...s })
    if (Array.isArray(data.dayNotes)) for (const n of data.dayNotes) await db.dayNotes.put({ ...n })
  })
  await initStore()
}

/**
 * 导入 Excel 解析后的数据（已逐行校验）
 * @param {{ events: object[], dayNotes: object[] }} data
 * @param {{ append?: boolean }} opts  append=true 时同标题+同日期的记录跳过，避免重复导入
 */
export async function importValidated(data, { append = true } = {}) {
  if (!data || !Array.isArray(data.events)) throw new Error('没有可导入的数据')
  const now = Date.now()
  let added = 0
  let skipped = 0
  await db.transaction('rw', db.events, db.dayNotes, async () => {
    const existing = append ? await db.events.toArray() : []
    const keys = new Set(existing.filter((e) => !e.archived).map((e) => `${e.title}|${e.date}`))
    for (const e of data.events) {
      const key = `${e.title}|${e.date}`
      if (append && keys.has(key)) { skipped += 1; continue }
      await db.events.add({ ...e, archived: false, hidden: false, sort: 0, createdAt: now, updatedAt: now })
      keys.add(key)
      added += 1
    }
    for (const n of data.dayNotes || []) await db.dayNotes.put({ ...n, updatedAt: now })
  })
  await initStore()
  return { added, skipped, notes: (data.dayNotes || []).length }
}

/** 预置一些示例数据（仅首次启动、且用户没有任何事件时） */
export async function seedSampleEventsIfEmpty() {
  const n = await db.events.count()
  if (n > 0) return false
  const today = store.today
  const samples = [
    { title: '春节', date: '2026-02-17', repeat: 'lunar-yearly', category: 'life', countMode: 'both', note: '农历正月初一', pinned: true, icon: 'cake', color: '#d9534f', iconStyle: '3d' },
    { title: '项目验收', date: addDays(today, 60), repeat: 'none', category: 'work', countMode: 'workday', note: '示例：按工作日倒数', pinned: false, icon: 'briefcase', color: '#3d5a80' },
    { title: '国庆节', date: '2026-10-01', repeat: 'yearly', category: 'life', countMode: 'natural', icon: 'flag', color: '#d9534f' }
  ]
  await db.events.bulkAdd(samples.map((s) => ({ ...s, sort: 0, archived: false, createdAt: Date.now(), updatedAt: Date.now() })))
  return true
}
