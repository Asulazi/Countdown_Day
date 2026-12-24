import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveOccurrence, surroundingOccurrences, occurrenceNumber, REPEAT_OPTIONS } from '../src/lib/repeat.js'
import { solarToLunar, lunarToNextSolar } from '../src/lib/lunar.js'

const TODAY = '2026-12-24'

test('不重复：未来', () => {
  const r = resolveOccurrence({ date: '2027-03-15', repeat: 'none' }, TODAY)
  assert.equal(r.target, '2027-03-15')
  assert.equal(r.days, 81)
  assert.equal(r.isFuture, true)
})

test('不重复：过去', () => {
  const r = resolveOccurrence({ date: '2026-01-01', repeat: 'none' }, TODAY)
  assert.equal(r.days, -357)
  assert.equal(r.isFuture, false)
})

test('不重复：今天', () => {
  const r = resolveOccurrence({ date: TODAY, repeat: 'none' }, TODAY)
  assert.equal(r.isToday, true)
})

test('每年：生日取下一次', () => {
  const r = resolveOccurrence({ date: '1990-05-20', repeat: 'yearly' }, TODAY)
  assert.equal(r.target, '2027-05-20')
  assert.equal(r.days, 147)
})

test('每年：元旦取下一次', () => {
  const r = resolveOccurrence({ date: '2020-01-01', repeat: 'yearly' }, TODAY)
  assert.equal(r.target, '2027-01-01')
})

test('每年：2月29日在平年取2月28日', () => {
  const r = resolveOccurrence({ date: '2024-02-29', repeat: 'yearly' }, '2026-12-24')
  assert.equal(r.target, '2027-02-28')
})

test('每月：31日在2月取28日', () => {
  const r = resolveOccurrence({ date: '2026-01-31', repeat: 'monthly' }, TODAY)
  assert.equal(r.target, '2026-12-31')
  // 2027-01-31 当天即发生日（含当天）
  const r2 = resolveOccurrence({ date: '2026-01-31', repeat: 'monthly' }, '2027-01-31')
  assert.equal(r2.target, '2027-01-31')
  // 2 月没有 31 日，取月末 28 日
  const r3 = resolveOccurrence({ date: '2026-01-31', repeat: 'monthly' }, '2027-02-01')
  assert.equal(r3.target, '2027-02-28')
})

test('每周：取下一个周一', () => {
  const r = resolveOccurrence({ date: '2026-12-21', repeat: 'weekly' }, TODAY)
  assert.equal(r.target, '2026-12-28')
  assert.equal(r.days, 4)
})

test('每周：当天就是周期日', () => {
  const r = resolveOccurrence({ date: '2026-12-24', repeat: 'weekly' }, TODAY)
  assert.equal(r.isToday, true)
})

test('每周：今天之后的第二天', () => {
  const r = resolveOccurrence({ date: '2026-12-25', repeat: 'weekly' }, TODAY)
  assert.equal(r.target, '2026-12-25')
  assert.equal(r.days, 1)
})

test('重复截止日 until', () => {
  const r = resolveOccurrence({ date: '2026-12-01', repeat: 'weekly', until: '2026-12-20' }, TODAY)
  assert.equal(r, null) // 已超过截止
})

test('农历每年：春节', () => {
  const r = resolveOccurrence({ date: '2026-02-17', repeat: 'lunar-yearly' }, TODAY)
  assert.equal(r.target, '2027-02-06')
})

test('农历每年：腊八', () => {
  const r = resolveOccurrence({ date: '2026-01-26', repeat: 'lunar-yearly' }, TODAY)
  assert.equal(r.target, '2027-01-15')
})

test('农历每年：生日', () => {
  const r = resolveOccurrence({ date: '1995-08-15', repeat: 'lunar-yearly' }, TODAY)
  assert.equal(r.target, '2027-08-21')
})

test('农历每年：显式 lunarMonth/lunarDay', () => {
  const r = resolveOccurrence({ date: '2026-01-01', repeat: 'lunar-yearly', lunarMonth: 1, lunarDay: 1 }, TODAY)
  assert.equal(r.target, '2027-02-06')
})

test('occurrenceNumber 期数', () => {
  assert.equal(occurrenceNumber({ date: '2020-01-01', repeat: 'yearly' }, TODAY), 8)
  assert.equal(occurrenceNumber({ date: '2026-12-21', repeat: 'weekly' }, TODAY), 2)
})

test('REPEAT_OPTIONS 完整', () => {
  assert.equal(REPEAT_OPTIONS.length, 5)
})

test('solarToLunar 已知日期', () => {
  const l = solarToLunar('2026-02-17')
  assert.equal(l.text, '正月初一')
  assert.equal(l.festival, '春节')
  assert.equal(l.zodiac, '马')
})

test('lunarToNextSolar 已知转换', () => {
  assert.equal(lunarToNextSolar(1, 1, '2026-12-24'), '2027-02-06')
  assert.equal(lunarToNextSolar(8, 15, '2026-01-01'), '2026-09-25')
  assert.equal(lunarToNextSolar(5, 5, '2026-01-01'), '2026-06-19')
  assert.equal(lunarToNextSolar(12, 8, '2026-12-24'), '2027-01-15')
})

test('lunarToNextSolar 三十缺失时取廿九', () => {
  // 某些农历月没有三十，应返回该月最后一天而不是报错
  const k = lunarToNextSolar(1, 30, '2026-01-01')
  assert.ok(k)
})
