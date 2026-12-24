<script setup>
/**
 * 农历日期滚轮选择器（模拟 iOS 原生 UIDatePicker 的底部滚轮）
 *
 * - 两列 scroll-snap 滚轮：月（正～腊）、日（初一～三十）
 * - 顶部「闰月」开关；工具栏「取消 / 完成」
 * - 滚动时实时 emit('update', { month, day, leap })，父组件可即时预览
 * - 点「完成」emit('confirm')；点「取消」或遮罩 emit('cancel')（父组件负责回滚）
 */
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { lockBodyScroll, blockBackdropTouchMove } from '../lib/scrollLock.js'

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
const ITEM_H = 44
const PAD = 3 // 上下各补 3 行，使首尾项都能滚到中间高亮带

const selMonth = ref(props.month || 5)
const selDay = ref(props.day || 15)
const selLeap = ref(Boolean(props.leap))
const monthEl = ref(null)
const dayEl = ref(null)

function emitUpdate() {
  emit('update', { month: selMonth.value, day: selDay.value, leap: selLeap.value })
}

function scrollToIndex(el, index, smooth = false) {
  if (!el) return
  el.scrollTo({ top: index * ITEM_H, behavior: smooth ? 'smooth' : 'auto' })
}

/** 滚动停稳后按对齐位置更新选中值 */
function onScroll(which) {
  const el = which === 'month' ? monthEl.value : dayEl.value
  if (!el) return
  const len = which === 'month' ? MONTHS.length : DAYS.length
  const idx = Math.max(0, Math.min(len - 1, Math.round(el.scrollTop / ITEM_H)))
  const val = idx + 1
  if (which === 'month') {
    if (selMonth.value !== val) { selMonth.value = val; emitUpdate() }
  } else if (selDay.value !== val) {
    selDay.value = val; emitUpdate()
  }
}

function pick(which, i) {
  scrollToIndex(which === 'month' ? monthEl.value : dayEl.value, i, true)
}

function toggleLeap() {
  selLeap.value = !selLeap.value
  emitUpdate()
}

function confirm() {
  emitUpdate()
  emit('confirm')
}

function onKey(e) {
  if (e.key === 'Escape') emit('cancel')
}

let unlock = null
onMounted(() => {
  unlock = lockBodyScroll()
  window.addEventListener('keydown', onKey)
  nextTick(() => {
    scrollToIndex(monthEl.value, (selMonth.value || 1) - 1)
    scrollToIndex(dayEl.value, (selDay.value || 1) - 1)
  })
})
onBeforeUnmount(() => {
  unlock?.()
  unlock = null
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="wheel-backdrop" @click.self="emit('cancel')" @touchmove="blockBackdropTouchMove">
    <div class="wheel-panel" role="dialog" aria-modal="true" aria-label="选择农历日期">
      <div class="wheel-toolbar">
        <button class="wheel-btn cancel" @click="emit('cancel')">取消</button>
        <span class="wheel-title">农历日期</span>
        <button class="wheel-btn done" @click="confirm">完成</button>
      </div>

      <div class="wheel-leap">
        <span class="leap-label">闰月</span>
        <button class="switch" :class="{ on: selLeap }" role="switch" :aria-checked="selLeap" @click="toggleLeap"></button>
      </div>

      <div class="wheel-area">
        <div ref="monthEl" class="wheel-col" data-scroll @scroll.passive="onScroll('month')">
          <div class="wheel-pad"></div>
          <button
            v-for="(m, i) in MONTHS"
            :key="m"
            class="wheel-item"
            :class="{ active: selMonth === i + 1 }"
            @click="pick('month', i)"
          >{{ m }}</button>
          <div class="wheel-pad"></div>
        </div>

        <div ref="dayEl" class="wheel-col" data-scroll @scroll.passive="onScroll('day')">
          <div class="wheel-pad"></div>
          <button
            v-for="(d, i) in DAYS"
            :key="d"
            class="wheel-item"
            :class="{ active: selDay === i + 1 }"
            @click="pick('day', i)"
          >{{ d }}</button>
          <div class="wheel-pad"></div>
        </div>

        <div class="wheel-band"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wheel-panel { --item-h: 44px; --visible: 7; --pad: 3; }

.wheel-backdrop {
  position: fixed; inset: 0; z-index: 120;
  background: rgba(20, 15, 10, 0.35);
  display: flex; align-items: flex-end; justify-content: center;
  animation: fadeIn 0.18s ease;
  overscroll-behavior: contain;
}
.wheel-panel {
  width: min(100%, 720px);
  background: var(--bg-elevated);
  border-top: 1px solid var(--border);
  padding-bottom: var(--safe-bottom);
  animation: slideUp 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
  box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.18);
}
.wheel-toolbar {
  display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
  padding: 10px 16px 6px;
}
.wheel-title { font-size: 13px; font-weight: 600; color: var(--text-secondary); }
.wheel-btn { font-size: 15px; font-weight: 500; color: var(--accent); padding: 6px 4px; }
.wheel-btn.cancel { justify-self: start; }
.wheel-btn.done { justify-self: end; font-weight: 600; }

.wheel-leap {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  padding: 2px 0 6px;
}
.leap-label { font-size: 13px; color: var(--text-secondary); }

.wheel-area {
  position: relative;
  display: grid; grid-template-columns: 1fr 1fr;
  height: calc(var(--item-h) * var(--visible));
  margin: 0 12px;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--bg-sunken);
}
.wheel-col {
  height: 100%;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  position: relative;
  z-index: 1;
}
.wheel-col::-webkit-scrollbar { display: none; }
.wheel-pad { height: calc(var(--item-h) * var(--pad)); scroll-snap-align: none; }
.wheel-item {
  display: flex; align-items: center; justify-content: center;
  width: 100%;
  height: var(--item-h);
  flex: none;
  scroll-snap-align: center;
  font-size: 18px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  transition: color 0.12s, transform 0.12s;
}
.wheel-item.active { color: var(--text); font-weight: 600; transform: scale(1.04); }

.wheel-band {
  position: absolute; left: 0; right: 0;
  top: calc(var(--item-h) * var(--pad));
  height: var(--item-h);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  border-top: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
  pointer-events: none;
  z-index: 0;
}
.wheel-area::before,
.wheel-area::after {
  content: ''; position: absolute; left: 0; right: 0; height: calc(var(--item-h) * 2);
  pointer-events: none; z-index: 2;
}
.wheel-area::before {
  top: 0;
  background: linear-gradient(to bottom, var(--bg-sunken), transparent);
}
.wheel-area::after {
  bottom: 0;
  background: linear-gradient(to top, var(--bg-sunken), transparent);
}

@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes slideUp { from { transform: translateY(40%); } to { transform: translateY(0); } }
</style>