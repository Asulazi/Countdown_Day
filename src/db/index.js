import Dexie from 'dexie'

export const db = new Dexie('countdown_day')

db.version(1).stores({
  // 事件表：date 为基准日期，sort 为手动排序值（越大越靠前）
  events: '++id, date, repeat, archived, pinned, sort, createdAt, updatedAt',
  // 工作日手动覆盖：key = 'YYYY-MM-DD'，value = 'work' | 'off'
  overrides: 'date',
  // 分类：内置 + 自定义
  categories: '++id, name, sort',
  // 键值设置
  settings: 'key'
})

// v2：在线兜底抓到的节假日按年缓存（本地 JSON 缺失时由 CDN 拉取后存入，离线仍可用）
db.version(2).stores({
  holidayCache: 'year, fetchedAt'
})

// v3：工作日日历的按日备注（date = 'YYYY-MM-DD'）
db.version(3).stores({
  dayNotes: 'date'
})

/** 读取全部日历备注 -> { [date]: note } */
export async function getDayNotes() {
  const rows = await db.dayNotes.toArray()
  const map = {}
  for (const r of rows) if (r.note) map[r.date] = r.note
  return map
}

/** 写入 / 清除某天的备注（空字符串 = 删除） */
export async function setDayNote(date, note) {
  const v = String(note || '').trim()
  if (!v) {
    await db.dayNotes.delete(date)
    return false
  }
  await db.dayNotes.put({ date, note: v, updatedAt: Date.now() })
  return true
}

/** 读取某年在 IndexedDB 里的节假日缓存 */
export async function getHolidayCache(year) {
  return (await db.holidayCache.where('year').equals(Number(year)).first()) || null
}

/** 写入某年节假日缓存 */
export async function setHolidayCache(entry) {
  const days = entry?.days || {}
  if (!entry?.year || Object.keys(days).length === 0) return false
  await db.holidayCache.put({
    year: Number(entry.year),
    days,
    source: entry.source || '',
    fetchedAt: entry.fetchedAt || new Date().toISOString(),
    cachedAt: new Date().toISOString()
  })
  return true
}

export const DEFAULT_SETTINGS = {
  theme: 'auto', // 'auto' | 'light' | 'dark'
  weekStartsOn: 1, // 1 周一开始
  defaultCountMode: 'both', // 'natural' | 'workday' | 'both'
  weekendAsWorkday: false // 兜底规则里是否把周六也算工作日（默认否）
}

export async function getSettings() {
  const rows = await db.settings.toArray()
  const merged = { ...DEFAULT_SETTINGS }
  for (const r of rows) merged[r.key] = r.value
  return merged
}

export async function setSetting(key, value) {
  await db.settings.put({ key, value })
}

export async function getOverrides() {
  const rows = await db.overrides.toArray()
  const map = {}
  for (const r of rows) map[r.date] = r.value
  return map
}

export async function setOverride(date, value) {
  if (value === 'work' || value === 'off') await db.overrides.put({ date, value })
  else await db.overrides.delete(date)
}

export async function getAllCategories() {
  const rows = await db.categories.toArray()
  return rows.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
}

export async function ensureDefaultCategories() {
  const count = await db.categories.count()
  if (count > 0) return
  const presets = [
    { key: 'life', name: '生活', icon: 'sparkles', color: '#e07a5f' },
    { key: 'work', name: '工作', icon: 'briefcase', color: '#3d5a80' },
    { key: 'family', name: '家庭', icon: 'heart', color: '#c96f9a' },
    { key: 'study', name: '学习', icon: 'book', color: '#6a994e' },
    { key: 'other', name: '其他', icon: 'tag', color: '#8d99ae' }
  ]
  await db.categories.bulkPut(presets.map((p, i) => ({ ...p, sort: i })))
}
