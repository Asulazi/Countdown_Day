/**
 * 节假日数据加载，逐级兜底：
 *   ① 内置 JSON   public/data/workdays/<year>.json（随安装包，离线可用）
 *   ② IndexedDB   之前在线拉取过的年份（离线可用）
 *   ③ 在线兜底    从 CDN 拉 holiday-cn 最新数据，成功后写入 IndexedDB
 *   ④ 都拿不到    返回 missing:true，工作日引擎按「周一至周五上班」估算并在日历页提示
 *
 * force=true（设置页「检查更新」）时顺序改为 ③ → ① → ②，确保能拿到上游修正后的数据。
 * ③ 受 24 小时节流，避免每次打开 App 都去探测尚未公布的年份。
 */
import { getHolidayCache, setHolidayCache, db } from '../db/index.js'
import { normalizeHolidayData } from './workday.js'

const cache = new Map()
/** 未公布年份的在线探测节流：24 小时内不重复请求（手动「检查更新」不受此限制） */
const ONLINE_PROBE_KEY = 'holiday-online-probed-at'
const ONLINE_PROBE_INTERVAL = 24 * 60 * 60 * 1000
const HOLIDAY_CDN = 'https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master'
/** 随安装包内置的年份清单（public/data/workdays/years.json），避免对未内置年份发 404 请求 */
let bundledYearsPromise = null
function loadBundledYears() {
  if (!bundledYearsPromise) {
    bundledYearsPromise = fetch(`${import.meta.env.BASE_URL}data/workdays/years.json`)
      .then((r) => (r.ok ? r.json() : { years: [] }))
      .then((m) => new Set((m?.years || []).map(Number)))
      .catch(() => new Set())
  }
  return bundledYearsPromise
}

async function getSettingRow(key) {
  try {
    return (await db.settings.get(key))?.value ?? null
  } catch {
    return null
  }
}
async function putSettingRow(key, value) {
  try {
    await db.settings.put({ key, value })
  } catch { /* 忽略 */ }
}

/** 距上次在线探测是否已超过节流间隔 */
async function onlineProbeAllowed() {
  const last = await getSettingRow(ONLINE_PROBE_KEY)
  if (!last) return true
  return Date.now() - Number(last) > ONLINE_PROBE_INTERVAL
}

export async function fetchHolidayYearOnline(year, { signal } = {}) {
  const res = await fetch(`${HOLIDAY_CDN}/${year}.json`, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const raw = await res.json()
  return normalizeHolidayData(raw, year)
}

/**
 * 加载某年节假日。force=true 时跳过内存/本地缓存重新拉取。
 * 返回 { year, days, source, fetchedAt, missing?, from?: 'bundled'|'online'|'cache' }
 */
export async function loadHolidayYear(year, { force = false } = {}) {
  const y = String(year)
  if (!force && cache.has(y)) return cache.get(y)
  const onlineAllowed = force || (await onlineProbeAllowed())
  const fromBundled = async () => {
    // 先查清单，清单里没有就不发请求，避免 404 噪音
    if (!(await loadBundledYears()).has(Number(y))) return null
    const r = await fetch(`${import.meta.env.BASE_URL}data/workdays/${y}.json`)
    return r.ok ? { ...(await r.json()), from: 'bundled' } : null
  }
  const fromCache = async () => {
    const hit = await getHolidayCache(y)
    if (hit?.days && Object.keys(hit.days).length) {
      return { year: hit.year, days: hit.days, source: hit.source, fetchedAt: hit.fetchedAt, from: 'cache' }
    }
    return null
  }
  const fromOnline = async () => {
    if (!onlineAllowed) return null
    try {
      const data = await fetchHolidayYearOnline(y)
      await setHolidayCache(data)
      return { ...data, from: 'online' }
    } catch (err) {
      console.info(`[节假日] ${y} 年在线兜底未取到（${err?.message || err}），按默认规则估算`)
      await putSettingRow(ONLINE_PROBE_KEY, Date.now())
      return null
    }
  }
  const tryAll = async (steps) => {
    for (const step of steps) {
      try {
        const r = await step()
        if (r) return r
      } catch { /* 继续下一级 */ }
    }
    return { year: Number(y), days: {}, missing: true }
  }
  // 常规：内置 → 缓存 → 在线；检查更新：在线 → 内置 → 缓存
  const promise = force ? tryAll([fromOnline, fromBundled, fromCache]) : tryAll([fromBundled, fromCache, fromOnline])
  cache.set(y, promise)
  return promise
}

/** 预加载 [当前年-1, 当前年+4] 共 6 个年份，覆盖未来 5 年倒数场景 */
export function holidayYearRange(fromKey = new Date()) {
  const y = typeof fromKey === 'string' ? Number(fromKey.slice(0, 4)) : fromKey.getFullYear()
  return Array.from({ length: 6 }, (_, i) => y - 1 + i)
}

/** 安装包内置的年份列表（升序），读取失败返回空数组 */
export async function getBundledYears() {
  try {
    return [...(await loadBundledYears())].sort((a, b) => a - b)
  } catch {
    return []
  }
}

/**
 * 需要加载的年份集合 = 内置清单全部年份 ∪ [当前年-1, 当前年+4]
 * 历史年份（如 2023、2024）从内置读取，未来未公布年份走在线兜底。
 */
export async function holidayYearsToLoad(fromKey = new Date()) {
  const set = new Set(holidayYearRange(fromKey))
  for (const y of await getBundledYears()) set.add(y)
  return [...set].sort((a, b) => a - b)
}

export async function loadHolidaysForRange(fromKey, toKey, { force = false } = {}) {
  const [a, b] = fromKey <= toKey ? [fromKey, toKey] : [toKey, fromKey]
  const years = new Set([a.slice(0, 4), b.slice(0, 4)])
  // 跨多年时把中间年份也加载
  for (let y = Number(a.slice(0, 4)); y <= Number(b.slice(0, 4)); y += 1) years.add(String(y))
  const entries = await Promise.all([...years].map((y) => loadHolidayYear(y, { force })))
  return Object.fromEntries(entries.map((e) => [String(e.year), e]))
}

export function clearHolidayCache() {
  cache.clear()
}
