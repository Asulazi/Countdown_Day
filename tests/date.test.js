import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toDateKey, parseDateKey, addDays, diffDays, monthMatrix, fullYearsBetween, eachDay, isValidDateKey } from '../src/lib/date.js'

test('toDateKey 按本地时区格式化', () => {
  assert.equal(toDateKey(new Date(2026, 0, 5)), '2026-01-05')
  assert.equal(toDateKey(new Date(2026, 11, 31)), '2026-12-31')
})

test('parseDateKey 拒绝自动进位的非法日期', () => {
  assert.equal(isValidDateKey('2026-02-30'), false)
  assert.equal(isValidDateKey('2026-02-28'), true)
  assert.equal(isValidDateKey('2024-02-29'), true)
  assert.equal(isValidDateKey('2025-02-29'), false)
  assert.equal(isValidDateKey('abc'), false)
})

test('diffDays 跨月跨年跨闰年', () => {
  assert.equal(diffDays('2026-12-24', '2027-03-15'), 81)
  assert.equal(diffDays('2026-01-01', '2026-01-01'), 0)
  assert.equal(diffDays('2026-03-01', '2026-02-28'), -1)
  assert.equal(diffDays('2024-02-28', '2024-03-01'), 2)
  assert.equal(diffDays('2025-02-28', '2025-03-01'), 1)
})

test('addDays 末日进位', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2026-03-01', -1), '2026-02-28')
  assert.equal(addDays('2024-02-28', 1), '2024-02-29')
})

test('monthMatrix 始终 42 格且周一开始', () => {
  const m = monthMatrix('2026-12-01', 1)
  assert.equal(m.length, 42)
  assert.equal(m[0], '2026-11-30') // 周一
  assert.equal(m.filter((k) => k.startsWith('2026-12')).length, 31)
})

test('fullYearsBetween 处理生日与 2月29日', () => {
  assert.equal(fullYearsBetween('1990-05-20', '2026-12-24'), 36)
  assert.equal(fullYearsBetween('1990-12-25', '2026-12-24'), 35)
  // 2025-02-28 当天尚未到 2月29日的等效日，所以是 24 岁（次日 3月1日才满 25）
  assert.equal(fullYearsBetween('2000-02-29', '2025-02-28'), 24)
  assert.equal(fullYearsBetween('2000-02-29', '2025-03-01'), 25)
  assert.equal(fullYearsBetween('2000-02-29', '2024-02-29'), 24)
})

test('eachDay 闭区间且受 limit 保护', () => {
  assert.deepEqual(eachDay('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  assert.equal(eachDay('2026-01-01', '2027-01-01').length, 366)
})
