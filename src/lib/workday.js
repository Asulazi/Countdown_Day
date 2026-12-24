/**
 * 工作日引擎（纯函数，无副作用）
 *
 * 判定优先级：
 *   1. 用户手动覆盖（ overrides[date] === 'work' | 'off' ）  最高
 *   2. 法定节假日数据（含调休补班周末）
 *   3. 默认规则：周一~周五上班，周六日休息
 *
 * 节假日数据格式（public/data/workdays/<year>.json）：
 *   { year, source, fetchedAt, days: { "2026-01-01": { off: true, name: "元旦" } } }
 */
import { eachDay, parseDateKey, addDays, diffDays, pad2 } from './date.js'

export const FALLBACK_YEARS_WARNING = '该年份法定节假日数据尚未收录，暂按周一至周五上班估算'

/** 把 holiday-cn 的原始格式转换为项目内部格式 */
export function normalizeHolidayData(raw, year) {
  const days = {}
  for (const item of raw?.days ?? []) {
    const key = item.date
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue
    days[key] = { off: Boolean(item.isOffDay), name: item.name || '' }
  }
  return {
    year: Number(year),
    source: raw?._sources?.[0]?.url || raw?.source || `https://github.com/NateScarlet/holiday-cn/blob/master/${year}.json`,
    fetchedAt: raw?.fetchedAt || new Date().toISOString(),
    days
  }
}

export class WorkdayCalendar {
  constructor({ holidays = {}, overrides = {}, weekStartsOn = 1 } = {}) {
    this.holidays = holidays
    this.overrides = overrides
    this.weekStartsOn = weekStartsOn
    this._cache = new Map()
  }

  /** 某一年是否有节假日数据 */
  hasYear(year) {
    const y = this.holidays[year] || this.holidays[String(year)]
    return Boolean(y?.days && Object.keys(y.days).length)
  }

  /** 某个日期范围内是否全部年份都有数据（否则计算结果需要提示估算） */
  coverage(fromKey, toKey) {
    const years = new Set()
    const [a, b] = fromKey <= toKey ? [fromKey, toKey] : [toKey, fromKey]
    for (const k of eachDay(a, b)) years.add(k.slice(0, 4))
    const missing = [...years].filter((x) => !this.hasYear(x))
    return { complete: missing.length === 0, missing }
  }

  /** 某天是否为工作日 */
  isWorkday(key) {
    if (this._cache.has(key)) return this._cache.get(key)
    let result
    const override = this.overrides[key]
    if (override === 'work' || override === 'off') {
      result = override === 'work'
    } else {
      const h = this.holidays[key.slice(0, 4)]?.days?.[key]
      if (h) result = !h.off
      else result = parseDateKey(key).getDay() % 6 !== 0
    }
    this._cache.set(key, result)
    return result
  }

  /** 当天的类型与名称，用于日历着色 */
  dayType(key) {
    const override = this.overrides[key]
    if (override === 'work') return { type: 'makeup', source: 'override', name: '手动设为上班' }
    if (override === 'off') return { type: 'holiday', source: 'override', name: '手动设为休息' }
    const h = this.holidays[key.slice(0, 4)]?.days?.[key]
    if (h) {
      return h.off
        ? { type: 'holiday', source: 'statutory', name: h.name }
        : { type: 'makeup', source: 'statutory', name: `${h.name}调休补班` }
    }
    const dow = parseDateKey(key).getDay()
    if (dow === 0 || dow === 6) return { type: 'weekend', source: 'default', name: '周末' }
    return { type: 'workday', source: 'default', name: '' }
  }

  /** (from, to] 区间内的工作日数量：目标日算、起始日不算 */
  countWorkdays(fromKey, toKey) {
    const from = parseDateKey(fromKey)
    const to = parseDateKey(toKey)
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0
    if (to <= from) return 0
    let count = 0
    for (const k of eachDay(addDays(fromKey, 1), toKey)) {
      if (this.isWorkday(k)) count += 1
    }
    return count
  }

  /** 双向工作日差：正数表示目标日在未来，负数表示已过 */
  countWorkdaysSigned(fromKey, toKey) {
    const natural = diffDays(fromKey, toKey)
    if (natural === 0) return 0
    if (natural > 0) return this.countWorkdays(fromKey, toKey)
    return -this.countWorkdays(toKey, fromKey)
  }

  /** 目标日不是工作日时，顺延到下一个工作日 */
  nextWorkday(key, { includeToday = false } = {}) {
    let cur = includeToday ? key : addDays(key, 1)
    for (let i = 0; i < 400; i += 1) {
      if (this.isWorkday(cur)) return cur
      cur = addDays(cur, 1)
    }
    return key
  }

  /** 过去的最近一个工作日（含当天） */
  prevWorkday(key) {
    let cur = key
    for (let i = 0; i < 400; i += 1) {
      if (this.isWorkday(cur)) return cur
      cur = addDays(cur, -1)
    }
    return key
  }

  /** 某月的统计与逐日信息 */
  monthStats(key) {
    const [y, m] = key.split('-').map(Number)
    const lastDay = new Date(y, m, 0).getDate()
    let workdays = 0
    let holidays = 0
    let makeups = 0
    const days = []
    for (let d = 1; d <= lastDay; d += 1) {
      const k = `${y}-${pad2(m)}-${pad2(d)}`
      const info = this.dayType(k)
      if (info.type === 'workday' || info.type === 'makeup') workdays += 1
      if (info.type === 'holiday') holidays += 1
      if (info.type === 'makeup') makeups += 1
      days.push({ date: k, ...info, isWorkday: info.type === 'workday' || info.type === 'makeup' })
    }
    return { workdays, holidays, makeups, days }
  }
}
