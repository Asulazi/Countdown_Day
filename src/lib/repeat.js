/**
 * 重复规则引擎
 *
 * 事件字段：
 *   date  'YYYY-MM-DD'  基准日期
 *   repeat 'none' | 'yearly' | 'monthly' | 'weekly' | 'lunar-yearly'
 *   until 'YYYY-MM-DD' | null  重复截止日（含）
 *
 * 核心思路：
 *   周期规则（年/月/周）先用"期数"粗定位，再做边界修正；
 *   农历每年用 lunar-javascript 逐年反查，范围只有几年，开销可忽略。
 */
import { addDays, diffDays, isValidDateKey, parseDateKey, pad2 } from './date.js'
import { lunarToNextSolar, solarToLunar } from './lunar.js'

export const REPEAT_OPTIONS = [
  { value: 'none', label: '不重复' },
  { value: 'yearly', label: '每年' },
  { value: 'monthly', label: '每月' },
  { value: 'weekly', label: '每周' },
  { value: 'lunar-yearly', label: '每年（农历）' }
]

/** 把 base 日期推 n 期，自动处理月末（1月31日 -> 2月28日）与 2月29日 */
function shift(base, repeat, n) {
  const d = parseDateKey(base)
  if (repeat === 'weekly') return addDays(base, n * 7)
  const months = repeat === 'yearly' ? n * 12 : n
  const lastDay = new Date(d.getFullYear(), d.getMonth() + months + 1, 0).getDate()
  const target = new Date(d.getFullYear(), d.getMonth() + months, Math.min(d.getDate(), lastDay))
  return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(target.getDate())}`
}

/** 农历月日：优先取事件显式保存的值，否则从基准日期反推 */
function lunarParts(event) {
  if (event.lunarMonth && event.lunarDay) return { month: Number(event.lunarMonth), day: Number(event.lunarDay) }
  return { ...solarToLunar(event.date), month: lunarMonthNumber(solarToLunar(event.date)), day: lunarDayNumber(solarToLunar(event.date)) }
}

const LM = { 正: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 冬: 11, 腊: 12 }
const LD = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']

function lunarMonthNumber(info) {
  const m = LM[info.month] || 1
  return info.leap ? -m : m
}

function lunarDayNumber(info) {
  return LD.indexOf(info.day) + 1 || 1
}

/** 找出 < upper 的最后一次发生日（含 base 本身） */
function lastLunarBefore(event, upper) {
  const { month, day } = lunarParts(event)
  const startYear = Number(event.date.slice(0, 4))
  const endYear = Number(upper.slice(0, 4))
  let best = null
  for (let y = startYear; y <= endYear; y += 1) {
    const k = lunarToNextSolar(month, day, `${y}-01-01`)
    if (!k) continue
    if (k >= event.date && k < upper && (!event.until || k <= event.until) && (!best || k > best)) best = k
  }
  return best
}

/** 找出 >= upper 的下一次发生日 */
function nextLunarFrom(event, upper) {
  const { month, day } = lunarParts(event)
  let k = lunarToNextSolar(month, day, upper)
  if (k && k < event.date) k = lunarToNextSolar(month, day, event.date)
  if (k && event.until && k > event.until) return null
  return k
}

/**
 * 返回 { prev, next, index }
 *   prev  < upper 的最后一次（无则 null）
 *   next  >= upper 的下一次（无则 null）
 *   index next 相对基准的期数（0 起），无法判断时 null
 */
export function surroundingOccurrences(event, upper) {
  const base = event.date
  if (!isValidDateKey(base)) return { prev: null, next: null, index: null }

  if (event.repeat === 'lunar-yearly') {
    const next = nextLunarFrom(event, upper)
    const prev = lastLunarBefore(event, upper)
    let index = null
    if (next) index = Number(next.slice(0, 4)) - Number(base.slice(0, 4))
    return { prev, next, index }
  }

  if (event.repeat === 'none') {
    return base < upper
      ? { prev: base, next: null, index: 0 }
      : { prev: null, next: base, index: 0 }
  }

  // 周期规则：粗估期数，再修正到 prev < upper <= next
  let k
  if (event.repeat === 'weekly') {
    k = Math.floor(diffDays(base, upper) / 7)
  } else {
    const bd = parseDateKey(base)
    const ud = parseDateKey(upper)
    const months = (ud.getFullYear() - bd.getFullYear()) * 12 + (ud.getMonth() - bd.getMonth())
    const step = event.repeat === 'yearly' ? 12 : 1
    // 用粗估值和候选值一起校正，避免月末情形差一期
    k = Math.floor(months / step)
    let c = shift(base, event.repeat, k)
    if (c >= upper) {
      // 可能是估算偏大，回退到合适期数
      while (k > 0 && c >= upper) {
        k -= 1
        c = shift(base, event.repeat, k)
      }
    } else {
      let c2 = shift(base, event.repeat, k + 1)
      while (c2 < upper) {
        k += 1
        c = c2
        c2 = shift(base, event.repeat, k + 1)
      }
    }
  }
  let prev = shift(base, event.repeat, k)
  let next = shift(base, event.repeat, k + 1)
  if (event.repeat === 'weekly') {
    // 修正 floor 在负数时的边界
    while (prev >= upper) {
      k -= 1
      prev = shift(base, event.repeat, k)
      next = shift(base, event.repeat, k + 1)
    }
    while (next < upper) {
      k += 1
      prev = shift(base, event.repeat, k)
      next = shift(base, event.repeat, k + 1)
    }
  }
  if (prev < base) prev = null
  if (event.until && prev && prev > event.until) prev = null
  if (event.until && next && next > event.until) next = null
  if (prev === null && base >= upper && k === -1) {
    prev = null
    next = base
    k = -1
  }
  return { prev, next, index: k + 1 }
}

/** 主入口：事件在 today 视角下的目标日与天数 */
export function resolveOccurrence(event, today) {
  const r = surroundingOccurrences(event, today)
  const target = r.next ?? r.prev
  if (!target) return null
  const days = diffDays(today, target)
  return {
    target,
    prev: r.prev,
    next: r.next,
    days,
    isToday: days === 0,
    isFuture: days > 0,
    index: r.index
  }
}

/** 距离目标日还有多少期（含首期），用于"第 N 个" */
export function occurrenceNumber(event, today) {
  const r = surroundingOccurrences(event, today)
  const target = r.next ?? r.prev
  if (!target) return null
  if (event.repeat === 'weekly') return Math.floor(diffDays(event.date, target) / 7) + 1
  if (event.repeat === 'lunar-yearly') return Number(target.slice(0, 4)) - Number(event.date.slice(0, 4)) + 1
  const a = parseDateKey(event.date)
  const b = parseDateKey(target)
  const months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
  return Math.floor(months / (event.repeat === 'yearly' ? 12 : 1)) + 1
}
