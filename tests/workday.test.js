import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WorkdayCalendar, normalizeHolidayData } from '../src/lib/workday.js'

// 2026 年真实节假日片段（来自 holiday-cn）
const HOLIDAYS_2026 = {
  '2026-01-01': { off: true, name: '元旦' },
  '2026-01-02': { off: true, name: '元旦' },
  '2026-01-03': { off: true, name: '元旦' },
  '2026-01-04': { off: false, name: '元旦' }, // 周日补班
  '2026-02-14': { off: false, name: '春节' }, // 周六补班
  '2026-02-16': { off: true, name: '春节' },
  '2026-02-17': { off: true, name: '春节' },
  '2026-02-18': { off: true, name: '春节' },
  '2026-02-19': { off: true, name: '春节' },
  '2026-02-20': { off: true, name: '春节' },
  '2026-02-23': { off: true, name: '春节' },
  '2026-02-28': { off: false, name: '春节' },
  '2026-04-06': { off: true, name: '清明' },
  '2026-05-01': { off: true, name: '劳动节' },
  '2026-05-04': { off: true, name: '劳动节' },
  '2026-05-05': { off: true, name: '劳动节' },
  '2026-05-09': { off: false, name: '劳动节' },
  '2026-10-01': { off: true, name: '国庆' },
  '2026-10-07': { off: true, name: '国庆' },
  '2026-10-10': { off: false, name: '国庆' }
}

function cal(overrides) {
  return new WorkdayCalendar({ holidays: { 2026: { days: HOLIDAYS_2026 } }, overrides })
}

test('默认规则：周一至周五上班', () => {
  const c = cal()
  assert.equal(c.isWorkday('2026-03-02'), true) // 周一
  assert.equal(c.isWorkday('2026-03-06'), true) // 周五
  assert.equal(c.isWorkday('2026-03-07'), false) // 周六
  assert.equal(c.isWorkday('2026-03-08'), false) // 周日
})

test('调休补班的周末算工作日', () => {
  const c = cal()
  assert.equal(c.isWorkday('2026-02-14'), true) // 周六补班
  assert.equal(c.isWorkday('2026-01-04'), true) // 周日补班
  assert.equal(c.isWorkday('2026-05-09'), true) // 周六补班
  assert.equal(c.isWorkday('2026-10-10'), true) // 周六补班
})

test('法定假日即使在工作日也休息', () => {
  const c = cal()
  assert.equal(c.isWorkday('2026-02-17'), false) // 周二 春节
  assert.equal(c.isWorkday('2026-10-01'), false) // 周四 国庆
  assert.equal(c.isWorkday('2026-05-01'), false) // 周五 劳动节
})

test('手动覆盖优先级最高', () => {
  const c = cal({ '2026-03-07': 'work', '2026-03-09': 'off', '2026-10-01': 'work' })
  assert.equal(c.isWorkday('2026-03-07'), true) // 周六强制上班
  assert.equal(c.isWorkday('2026-03-09'), false) // 周一强制休息
  assert.equal(c.isWorkday('2026-10-01'), true) // 法定假日强制上班
})

test('dayType 区分来源', () => {
  const c = cal({ '2026-03-07': 'work' })
  assert.deepEqual(c.dayType('2026-03-07'), { type: 'makeup', source: 'override', name: '手动设为上班' })
  assert.equal(c.dayType('2026-02-14').source, 'statutory')
  assert.equal(c.dayType('2026-02-14').type, 'makeup')
  assert.equal(c.dayType('2026-03-08').type, 'weekend')
  assert.equal(c.dayType('2026-03-03').type, 'workday')
})

test('countWorkdays 区间 (from, to]：目标日算、起始日不算', () => {
  const c = cal()
  // 2026-03-02(一) -> 2026-03-06(五)：3,4,5,6 共 4 个工作日
  assert.equal(c.countWorkdays('2026-03-02', '2026-03-06'), 4)
  // 同一天为 0
  assert.equal(c.countWorkdays('2026-03-02', '2026-03-02'), 0)
  // 周五 -> 下周一：6(六)7(日)8(一) => 1 个
  assert.equal(c.countWorkdays('2026-03-06', '2026-03-09'), 1)
})

test('countWorkdays 跨越春节假期', () => {
  const c = cal()
  // 2026-02-13(五) -> 2026-02-24(二)
  // 14 六补班 算; 15周日(无数据=>休) ; 16-20 休; 21六休; 22日休; 23 休(春节); 24 二 算
  // 工作日: 14, 24 => 2
  assert.equal(c.countWorkdays('2026-02-13', '2026-02-24'), 2)
})

test('countWorkdaysSigned 双向', () => {
  const c = cal()
  assert.equal(c.countWorkdaysSigned('2026-03-02', '2026-03-06'), 4)
  assert.equal(c.countWorkdaysSigned('2026-03-06', '2026-03-02'), -4)
  assert.equal(c.countWorkdaysSigned('2026-03-02', '2026-03-02'), 0)
})

test('coverage 缺失年份提示', () => {
  const c = cal()
  assert.equal(c.coverage('2026-01-01', '2026-06-01').complete, true)
  const r = c.coverage('2026-12-01', '2027-03-01')
  assert.equal(r.complete, false)
  assert.deepEqual(r.missing, ['2027'])
})

test('nextWorkday 顺延跳过周末与假日', () => {
  const c = cal()
  assert.equal(c.nextWorkday('2026-03-06'), '2026-03-09') // 周五 -> 下周一
  assert.equal(c.nextWorkday('2026-03-07'), '2026-03-09') // 周六 -> 下周一
  assert.equal(c.nextWorkday('2026-04-03'), '2026-04-07') // 清明前 -> 节后
  assert.equal(c.nextWorkday('2026-03-09', { includeToday: true }), '2026-03-09')
})

test('prevWorkday 往前找', () => {
  const c = cal()
  assert.equal(c.prevWorkday('2026-03-08'), '2026-03-06')
  assert.equal(c.prevWorkday('2026-03-06'), '2026-03-06')
})

test('monthStats 统计正确', () => {
  const c = cal()
  const s = c.monthStats('2026-03-01')
  assert.equal(s.days.length, 31)
  assert.equal(s.workdays + s.holidays, 22 + 0) // 3月无假日, 22 个工作日
})

test('normalizeHolidayData 转换 holiday-cn 格式', () => {
  const raw = { days: [{ date: '2026-01-01', isOffDay: true, name: '元旦' }, { date: 'bad', isOffDay: true }] }
  const n = normalizeHolidayData(raw, 2026)
  assert.equal(Object.keys(n.days).length, 1)
  assert.deepEqual(n.days['2026-01-01'], { off: true, name: '元旦' })
  assert.equal(n.year, 2026)
})
