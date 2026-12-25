<script setup>
/**
 * 底部滚轮弹层（壳）：遮罩 + 工具栏（取消 / 标题 / 完成）+ 若干 WheelPicker 列 + 中间高亮带
 *
 * 插槽：
 *  - default：滚轮列（父组件放 <WheelPicker>，用 grid 排布）
 *  - extra（可选）：工具栏与滚轮之间的一行附加控件（如农历「闰月」开关）
 *  - footer（可选）：滚轮下方的提示
 */
import { onMounted, onBeforeUnmount } from 'vue'
import { lockBodyScroll, blockBackdropTouchMove } from '../lib/scrollLock.js'

const props = defineProps({
  title: { type: String, default: '请选择' },
  columns: { type: Number, default: 2 }
})
const emit = defineEmits(['confirm', 'cancel'])

function onKey(e) {
  if (e.key === 'Escape') emit('cancel')
}

let unlock = null
onMounted(() => {
  unlock = lockBodyScroll()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  unlock?.()
  unlock = null
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="wheel-backdrop" @click.self="emit('cancel')" @touchmove="blockBackdropTouchMove">
    <div class="wheel-panel" role="dialog" aria-modal="true" :aria-label="title">
      <div class="wheel-toolbar">
        <button class="wheel-btn cancel" @click="emit('cancel')">取消</button>
        <span class="wheel-title">{{ title }}</span>
        <button class="wheel-btn done" @click="emit('confirm')">完成</button>
      </div>

      <div v-if="$slots.extra" class="wheel-extra"><slot name="extra" /></div>

      <div class="wheel-area" :style="{ '--cols': columns }">
        <slot />
        <div class="wheel-band"></div>
      </div>

      <div v-if="$slots.footer" class="wheel-footer"><slot name="footer" /></div>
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

.wheel-extra {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  padding: 2px 16px 8px;
}

.wheel-area {
  position: relative;
  display: grid; grid-template-columns: repeat(var(--cols, 2), 1fr);
  height: calc(var(--item-h) * var(--visible));
  margin: 0 12px;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--bg-sunken);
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
.wheel-footer {
  padding: 10px 16px 4px;
  font-size: 12px; color: var(--text-tertiary); text-align: center;
}

@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes slideUp { from { transform: translateY(40%); } to { transform: translateY(0); } }
</style>