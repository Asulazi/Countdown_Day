<script setup>
/**
 * 农历日期滚轮选择器（iOS 风格底部弹层）
 *
 * - 两列：月（正～腊）、日（初一～三十），指针驱动（见 WheelPicker）
 * - 顶部「闰月」开关；工具栏「取消 / 完成」
 * - 滚动时实时 emit('update', { month, day, leap })，父组件可即时预览
 * - 点「完成」emit('confirm')；点「取消」或遮罩 emit('cancel')（父组件负责回滚）
 */
import { ref } from 'vue'
import WheelSheet from './WheelSheet.vue'
import WheelPicker from './WheelPicker.vue'

const props = defineProps({
  month: { type: Number, default: null },
  day: { type: Number, default: null },
  leap: { type: Boolean, default: false }
})
const emit = defineEmits(['update', 'confirm', 'cancel'])

const MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月']
const DAYS = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
]
const monthItems = MONTHS.map((m, i) => ({ value: i + 1, label: m }))
const dayItems = DAYS.map((d, i) => ({ value: i + 1, label: d }))

const m = ref(props.month || 5)
const d = ref(props.day || 15)
const leap = ref(Boolean(props.leap))

function emitUpdate() {
  emit('update', { month: m.value, day: d.value, leap: Boolean(leap.value) })
}
function onMonth(v) { m.value = v; emitUpdate() }
function onDay(v) { d.value = v; emitUpdate() }
function toggleLeap() { leap.value = !leap.value; emitUpdate() }
function confirm() { emitUpdate(); emit('confirm') }
</script>

<template>
  <WheelSheet title="农历日期" :columns="2" @confirm="confirm" @cancel="emit('cancel')">
    <template #extra>
      <span class="leap-label">闰月</span>
      <button class="switch" :class="{ on: leap }" role="switch" :aria-checked="leap" @click="toggleLeap"></button>
    </template>
    <WheelPicker :items="monthItems" :value="m" aria-label="农历月份" @update:value="onMonth" />
    <WheelPicker :items="dayItems" :value="d" aria-label="农历日期" @update:value="onDay" />
  </WheelSheet>
</template>

<style scoped>
.leap-label { font-size: 13px; color: var(--text-secondary); }
</style>