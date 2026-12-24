/**
 * 日期工具：全部以本地时区的「日历日」为单位，日期一律用 YYYY-MM-DD 字符串表示。
 * 刻意不使用时间戳做日期运算，避免 UTC 与本地时区换算导致差一天。
 */

const DAY_MS = 86400000

export function pad2(n) {
  return String(n).padStart(2, '0')
}

/** 把任意日期格式化为 YYYY-MM-DD（按本地时区） */
export function toDateKey(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** 解析 YYYY-MM-DD 为本地时区当日 00:00 的 Date（非法输入返回 Invalid Date） */
export function parseDateKey(key) {
  if (typeof key !== 'string') return new Date(NaN)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!m) return new Date(NaN)
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  // 拒绝 2026-02-30 这类被 Date 自动进位的非法日期
  if (d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return new Date(NaN)
  return d
}

export function isValidDateKey(key) {
  return !Number.isNaN(parseDateKey(key).getTime())
}

export function addDays(key, n) {
  const d = parseDateKey(key)
  d.setDate(d.getDate() + n)
  return toDateKey(d)
}

export function diffDays(fromKey, toKey) {
  // 用 UTC 分量做差，规避夏令时（境外时区）带来的 23/25 小时问题
  const a = parseDateKey(fromKey)
  const b = parseDateKey(toKey)
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS)
}

export function startOfWeek(key, weekStartsOn = 1) {
  const d = parseDateKey(key)
  const day = d.getDay()
  const diff = (day - weekStartsOn + 7) % 7
  return addDays(key, -diff)
}

export function startOfMonth(key) {
  return key.slice(0, 7) + '-01'
}

export function endOfMonth(key) {
  const [y, m] = key.split('-').map(Number)
  return toDateKey(new Date(y, m, 0))
}

/** 生成 [from, to] 闭区间内的所有日期 key，最多 4000 天防止失控 */
export function eachDay(fromKey, toKey, limit = 4000) {
  const out = []
  let cur = fromKey
  let guard = 0
  while (diffDays(cur, toKey) >= 0 && guard < limit) {
    out.push(cur)
    guard += 1
    cur = addDays(cur, 1)
  }
  return out
}

/** 当月日历矩阵：始终 6 行 x 7 列，含上下月补位日期 */
export function monthMatrix(key, weekStartsOn = 1) {
  const first = startOfMonth(key)
  const start = startOfWeek(first, weekStartsOn)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

export const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六']

export function weekday(key) {
  return parseDateKey(key).getDay()
}

export function formatCNYearMonth(key) {
  const [y, m] = key.split('-').map(Number)
  return `${y}年${m}月`
}

export function formatCN(key) {
  const d = parseDateKey(key)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

export function formatCNShort(key) {
  const d = parseDateKey(key)
  return `${d.getMonth() + 1}月${d.getDate()}日 周${WEEKDAY_NAMES[d.getDay()]}`
}

export function todayKey() {
  return toDateKey(new Date())
}

/** 距离今天的天数：未来为正，今天为 0，过去为负 */
export function relativeDays(targetKey, today = todayKey()) {
  return diffDays(today, targetKey)
}

/** 计算年龄/周年数：已满几年 */
export function fullYearsBetween(fromKey, toKey) {
  const a = parseDateKey(fromKey)
  const b = parseDateKey(toKey)
  let years = b.getFullYear() - a.getFullYear()
  const anchor = new Date(b.getFullYear(), a.getMonth(), a.getDate())
  if (anchor > b) years -= 1
  // 2月29日生日在平年按 2月28日计算
  if (a.getMonth() === 1 && a.getDate() === 29 && !isLeapYear(b.getFullYear())) {
    const leapAnchor = new Date(b.getFullYear(), 1, 28)
    if (leapAnchor > b) years -= 1
  }
  return years
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}
