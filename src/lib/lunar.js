/**
 * 农历工具：基于 lunar-javascript（MIT）
 * lunar-javascript 对象在创建时不可跨年份随意复用，因此每次按需构造。
 */
import { Solar, Lunar } from 'lunar-javascript'

const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']
const LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']

function pad2(n) {
  return String(n).padStart(2, '0')
}

function solarKey(s) {
  return `${s.getYear()}-${pad2(s.getMonth())}-${pad2(s.getDay())}`
}

/** 公历 YYYY-MM-DD -> 农历信息 */
export function solarToLunar(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const lunar = Solar.fromYmd(y, m, d).getLunar()
  const mIdx = Math.abs(lunar.getMonth()) - 1
  const dIdx = lunar.getDay() - 1
  return {
    month: LUNAR_MONTHS[mIdx] || '',
    day: LUNAR_DAYS[dIdx] || '',
    leap: lunar.getMonth() < 0,
    text: `${lunar.getMonth() < 0 ? '闰' : ''}${LUNAR_MONTHS[mIdx] || ''}月${LUNAR_DAYS[dIdx] || ''}`,
    zodiac: lunar.getYearShengXiao(),
    ganzhi: lunar.getYearInGanZhi(),
    festival: lunar.getFestivals()?.[0] || ''
  }
}

/** 公历当天是否农历节日（春节、端午、中秋等） */
export function lunarFestival(dateKey) {
  return solarToLunar(dateKey).festival
}

/**
 * 农历日期 -> 从 fromKey 起（含当天）最近一次对应的公历日期
 * @param lunarMonth 1~12，闰月传负数（如闰六月传 -6）
 * @param lunarDay 1~30；若该年此月没有三十，则取该月最后一天
 */
export function lunarToNextSolar(lunarMonth, lunarDay, fromKey) {
  const fy = Number(fromKey.slice(0, 4))
  for (let year = fy; year <= fy + 3; year += 1) {
    const months = lunarMonth < 0 ? [-lunarMonth] : [lunarMonth, -lunarMonth]
    // 先尝试非闰月再闰月，但只接受真实存在的月
    for (const m of months) {
      let lunar
      try {
        lunar = Lunar.fromYmd(year, m, 1)
      } catch {
        continue
      }
      if (lunar.getMonth() !== m) continue
      const maxDay = lunar.getMonth() === m ? (() => {
        // 找该月最后一天：逐日试探最多 30
        for (let d = 30; d >= 29; d -= 1) {
          try {
            const t = Lunar.fromYmd(year, m, d)
            if (t.getMonth() === m) return d
          } catch {
            /* 该日不存在 */
          }
        }
        return 29
      })() : 29
      const day = Math.min(lunarDay, maxDay)
      try {
        const s = Lunar.fromYmd(year, m, day).getSolar()
        const key = solarKey(s)
        if (key >= fromKey) return key
      } catch {
        /* 继续 */
      }
    }
  }
  return null
}

/** 公历节日（元旦、劳动节、国庆节等，用于列表角标） */
export function solarFestival(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number)
  return Solar.fromYmd(y, m, d).getFestivals()?.[0] || ''
}

/** 标准化用户输入的农历月日，返回 { month, day, label } */
export function lunarDateLabel(month, day, leap = false) {
  return `${leap ? '闰' : ''}${LUNAR_MONTHS[Math.abs(month) - 1]}月${LUNAR_DAYS[day - 1]}`
}
