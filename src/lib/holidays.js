/**
 * 节假日数据加载：带内存缓存 + 按年按需加载
 * 文件位于 public/data/workdays/<year>.json，由 scripts/sync-holidays.mjs 生成
 */
const cache = new Map()

export async function loadHolidayYear(year) {
  const y = String(year)
  if (cache.has(y)) return cache.get(y)
  const promise = fetch(`${import.meta.env.BASE_URL}data/workdays/${y}.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })
    .catch((err) => {
      console.warn(`[节假日] 加载 ${y} 年数据失败，将按默认规则估算`, err)
      return { year: Number(y), days: {}, missing: true }
    })
  cache.set(y, promise)
  return promise
}

export async function loadHolidaysForRange(fromKey, toKey) {
  const [a, b] = fromKey <= toKey ? [fromKey, toKey] : [toKey, fromKey]
  const years = new Set([a.slice(0, 4), b.slice(0, 4)])
  // 跨多年时把中间年份也加载
  for (let y = Number(a.slice(0, 4)); y <= Number(b.slice(0, 4)); y += 1) years.add(String(y))
  const entries = await Promise.all([...years].map((y) => loadHolidayYear(y)))
  return Object.fromEntries(entries.map((e) => [String(e.year), e]))
}

export function clearHolidayCache() {
  cache.clear()
}
