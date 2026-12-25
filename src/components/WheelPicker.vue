<script setup>
/**
 * 通用滚轮列（指针驱动，不依赖 scroll-snap）
 *
 * - 用 pointer 事件自己算偏移，位置完全可控：iOS 惯性滚动不会把选中项带偏
 * - 拖动 1:1 跟手；松手按速度投影落点后吸附到最近项（rAF 缓动）
 * - 点某一项直接滑过去
 * - 可用键盘上下键 / 滚轮微调（桌面调试友好）
 *
 * props.items: string[] | { value, label }[]
 * v-model:value 当前项的 value
 */
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  value: { type: [String, Number], default: null },
  itemH: { type: Number, default: 44 },
  visible: { type: Number, default: 7 },
  ariaLabel: { type: String, default: '' }
})
const emit = defineEmits(['update:value'])

const ITEM_H = computed(() => props.itemH)
const PAD = computed(() => Math.floor(props.visible / 2))
const listEl = ref(null)

function itemValue(it) { return it && typeof it === 'object' ? it.value : it }
function itemLabel(it) { return it && typeof it === 'object' ? it.label : String(it) }

/** 当前 value 对应的索引 */
function indexOf(v) {
  const i = props.items.findIndex((it) => itemValue(it) === v)
  return i < 0 ? 0 : i
}

/** track 相对列表顶部的位移：第 index 项居中时 offset = (PAD - index) * ITEM_H */
const offset = ref(0)
const index = ref(indexOf(props.value))

function offsetFor(i) { return (PAD.value - i) * ITEM_H.value }

function emitIndex(i) {
  const it = props.items[i]
  if (it == null) return
  index.value = i
  emit('update:value', itemValue(it))
}

function snapTo(i, animate = true) {
  const max = props.items.length - 1
  const clamped = Math.max(0, Math.min(max, i))
  offset.value = offsetFor(clamped)
  if (clamped !== index.value) emitIndex(clamped)
  return clamped
}

/* ---------- 拖动 ---------- */
const dragging = ref(false)
let suppressClick = false
let startY = 0
let startOffset = 0
let lastY = 0
let lastT = 0
let velocity = 0
let moved = false
let raf = 0

function onPointerDown(e) {
  if (e.button != null && e.button !== 0 && e.pointerType === 'mouse') return
  cancelAnimationFrame(raf)
  dragging.value = true
  moved = false
  startY = lastY = e.clientY
  startOffset = offset.value
  lastT = performance.now()
  velocity = 0
  listEl.value?.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e) {
  if (!dragging.value) return
  const dy = e.clientY - startY
  if (!moved && Math.abs(dy) < 3) return
  moved = true
  const max = props.items.length - 1
  const lo = offsetFor(max)
  const hi = offsetFor(0)
  // 边缘阻尼
  let next = startOffset + dy
  if (next > hi) next = hi + (next - hi) * 0.3
  else if (next < lo) next = lo + (next - lo) * 0.3
  offset.value = next
  const now = performance.now()
  const dt = now - lastT
  if (dt > 0) {
    velocity = (e.clientY - lastY) / dt // px / ms，正值向下
    lastY = e.clientY
    lastT = now
  }
  // 拖动过程中实时更新高亮（按最近项）
  const near = nearestIndex()
  if (near !== index.value) emitIndex(near)
}

function nearestIndex() {
  return Math.max(0, Math.min(props.items.length - 1, Math.round(PAD.value - offset.value / ITEM_H.value)))
}

function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  // 拖动过：松手后这次 click 不再当作「点选」
  if (moved) {
    suppressClick = true
    setTimeout(() => (suppressClick = false), 50)
  }
  // 按速度投影 120ms 后的落点，再吸附最近项
  const projected = offset.value + velocity * 120
  let target = Math.round(PAD.value - projected / ITEM_H.value)
  if (!moved) target = index.value
  if (velocity === 0 || Math.abs(velocity) < 0.05) target = nearestIndex()
  animateTo(Math.max(0, Math.min(props.items.length - 1, target)))
}

function animateTo(i) {
  const from = offset.value
  const to = offsetFor(i)
  if (Math.abs(from - to) < 0.5) { snapTo(i); return }
  const dist = to - from
  const dur = Math.min(420, 160 + Math.abs(dist) * 0.9)
  const t0 = performance.now()
  cancelAnimationFrame(raf)
  const step = (now) => {
    const t = Math.min(1, (now - t0) / dur)
    const e = 1 - Math.pow(1 - t, 3)
    offset.value = from + dist * e
    if (t < 1) raf = requestAnimationFrame(step)
    else snapTo(i, false)
  }
  raf = requestAnimationFrame(step)
}

function onWheel(e) {
  e.preventDefault()
  cancelAnimationFrame(raf)
  const dir = e.deltaY > 0 ? 1 : -1
  animateTo(index.value + dir)
}

function onKey(e) {
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); animateTo(index.value + 1) }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); animateTo(index.value - 1) }
}

function pick(i) {
  if (suppressClick) return
  animateTo(i)
}

// 外部 value 变化（父组件重置）时同步
watch(() => props.value, (v) => {
  const i = indexOf(v)
  if (i !== index.value && !dragging.value) { index.value = i; animateTo(i) }
})
watch(() => props.items, () => { snapTo(indexOf(props.value), false) })

onMounted(() => {
  index.value = indexOf(props.value)
  offset.value = offsetFor(index.value)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <div
    ref="listEl"
    class="wp"
    role="listbox"
    :aria-label="ariaLabel"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @wheel="onWheel"
    @keydown="onKey"
    tabindex="0"
  >
    <div class="wp-track" :style="{ transform: `translateY(${offset}px)` }">
      <div
        v-for="(it, i) in items"
        :key="itemValue(it)"
        class="wp-item"
        :class="{ active: i === index }"
        :style="{ height: itemH + 'px' }"
        role="option"
        :aria-selected="i === index"
        @click="pick(i)"
      >{{ itemLabel(it) }}</div>
    </div>
  </div>
</template>

<style scoped>
.wp {
  position: relative; height: 100%;
  overflow: hidden; cursor: grab;
  touch-action: none; user-select: none; -webkit-user-select: none;
  outline: none;
}
.wp:active { cursor: grabbing; }
.wp-track { will-change: transform; }
.wp-item {
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; color: var(--text-secondary);
  font-variant-numeric: tabular-nums; white-space: nowrap;
  transition: color 0.12s, font-weight 0.12s;
}
.wp-item.active { color: var(--text); font-weight: 600; }
</style>