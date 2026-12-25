<script setup>
/**
 * 公历日期滚轮选择器（iOS 风格底部弹层）
 *
 * - 三列：年 / 月 / 日，指针驱动（见 WheelPicker）
 * - 日数随年月变化（含闰年）；切换年月后若原「日」超出则钳到月末
 * - 滚动时实时 emit('update', { year, month, day, key })，key 为 YYYY-MM-DD
 */
import { ref, computed, watch } from 'vue'
import WheelSheet from './WheelSheet.vue'
import WheelPicker from './WheelPicker.vue'
import { todayKey } from '../lib/date.js'

const props = defineProps({
  /** 初始日期 'YYYY-MM-DD' */
  modelValue: { type: String, default: '' },
  /** 年份范围：默认今年 -10 ～ +20 */
  yearFrom: { type: Number, default: null },
  yearTo: { type: Number, default: null },
  title: { type: String, default: '日期' }
})
const emit = defineEmits(['update', 'confirm', 'cancel'])

const nowYear = Number(todayKey().slice(0, 4))
const Y0 = props.yearFrom ?? nowYear - 10
const Y1 = props.yearTo ?? nowYear + 20
const yearItems = []
for (let y = Y0; y <= Y1; y++) yearItems.push({ value: y, label: `${y}年` })
const monthItems = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}月` }))

const init = parseKey(props.modelValue) || parseKey(todayKey())
const y = ref(init.y)
const m = ref(init.m)
const d = ref(init.d)

function parseKey(k) {
  const mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k || ''))
  if (!mm) return null
  const yy = Number(mm[1]), mo = Number(mm[2]), dd = Number(mm[3])
  if (mo < 1 || mo > 12 || dd < 1 || dd > 31) return null
  return { y: yy, m: mo, d: dd }
}

function daysInMonth(yy, mo) {
  return new Date(yy, mo, 0).getDate()
}

const dayItems = computed(() => {
  const n = daysInMonth(y.value, m.value)
  return Array.from({ length: n }, (_, i) => ({ value: i + 1, label: `${i + 1}日` }))
})

const maxDay = computed(() => dayItems.value.length)
// 日超出当月天数时钳到月末
watch(maxDay, (n) => { if (d.value > n) d.value = n })

function pad2(n) { return String(n).padStart(2, '0') }
const key = computed(() => `${y.value}-${pad2(m.value)}-${pad2(d.value)}`)

function emitUpdate() {
  emit('update', { year: y.value, month: m.value, day: d.value, key: key.value })
}
function onYear(v) { y.value = v; clampDay(); emitUpdate() }
function onMonth(v) { m.value = v; clampDay(); emitUpdate() }
function onDay(v) { d.value = v; emitUpdate() }
function clampDay() {
  const n = daysInMonth(y.value, m.value)
  if (d.value > n) d.value = n
}
function confirm() { emitUpdate(); emit('confirm') }
</script>

<template>
  <WheelSheet :title="title" :columns="3" @confirm="confirm" @cancel="emit('cancel')">
    <WheelPicker :items="yearItems" :value="y" aria-label="年份" @update:value="onYear" />
    <WheelPicker :items="monthItems" :value="m" aria-label="月份" @update:value="onMonth" />
    <WheelPicker :items="dayItems" :value="d" aria-label="日" @update:value="onDay" />
  </WheelSheet>
</template>