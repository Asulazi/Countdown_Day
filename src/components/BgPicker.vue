<script setup>
/**
 * 详情页背景选择页（全屏）
 *
 * - 预设渐变：12 个事件色 × 3 个变体（柔和 / 鲜明 / 深邃），按色分组展示
 * - 自定义图片：从相册选，自动压缩到 1600px JPEG 存入事件
 * - 底部「移除背景」恢复默认
 * 任何选择都实时 emit('update', bg | null)；返回时 emit('close')
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import Icon from './Icon.vue'
import { lockBodyScroll } from '../lib/scrollLock.js'
import { gradientPresets, fileToBackground } from '../lib/backgrounds.js'

const props = defineProps({
  bg: { type: Object, default: null },
  /** 当前事件色，用于把对应色组排在最前 */
  accent: { type: String, default: '' }
})
const emit = defineEmits(['update', 'close'])

const presets = gradientPresets()
const groups = computed(() => {
  const byColor = new Map()
  for (const p of presets) {
    if (!byColor.has(p.color)) byColor.set(p.color, { color: p.color, name: p.colorName, items: [] })
    byColor.get(p.color).items.push(p)
  }
  const arr = [...byColor.values()]
  // 当前事件色所在的组排最前
  arr.sort((a, b) => (a.color === props.accent ? -1 : b.color === props.accent ? 1 : 0))
  return arr
})

const current = ref(props.bg || null)
const busy = ref(false)
const fileEl = ref(null)
/** 默认背景：详情页 Hero 按事件色自动生成的淡渐变（与 EventDetail 的 fallback 完全一致） */
const isDefault = computed(() => !current.value)
/** 用 CSS 变量而不是写死色值，深色模式自动跟随 */
const defaultStyle = computed(() => {
  const c = props.accent || '#e07a5f'
  return {
    background: `linear-gradient(160deg, color-mix(in srgb, ${c} 16%, var(--bg-elevated)), var(--bg-elevated) 70%)`
  }
})

function isPresetActive(p) {
  return current.value?.type === 'gradient' && current.value.value === p.key
}

function pickPreset(p) {
  current.value = { type: 'gradient', value: p.key }
  emit('update', current.value)
}
function pickDefault() {
  current.value = null
  emit('update', null)
}

async function onFile(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  busy.value = true
  try {
    const dataUrl = await fileToBackground(file)
    current.value = { type: 'image', value: dataUrl }
    emit('update', current.value)
  } catch (err) {
    console.error(err)
    emit('error', err?.message || '图片处理失败')
  } finally {
    busy.value = false
  }
}

let unlock = null
onMounted(() => { unlock = lockBodyScroll() })
onBeforeUnmount(() => { unlock?.(); unlock = null })
</script>

<template>
  <div class="bg-page" role="dialog" aria-modal="true" aria-label="选择背景">
    <header class="bg-top">
      <button class="back" @click="emit('close')"><Icon name="chevron-left" :size="22" />返回</button>
      <span class="title">选择背景</span>
      <button class="done" @click="emit('close')">完成</button>
    </header>

    <div class="bg-body" data-scroll>
      <section class="sec">
        <h4>默认背景</h4>
        <button class="default-card" :class="{ active: isDefault }" :style="defaultStyle" @click="pickDefault">
          <div class="default-disc"><Icon name="sparkles" :size="20" /></div>
          <div class="default-text">
            <div class="default-title">跟随事件颜色</div>
            <div class="default-desc">{{ isDefault ? '当前正在使用' : '点击恢复默认背景' }}</div>
          </div>
          <Icon v-if="isDefault" name="check" :size="18" :stroke="2.8" class="default-check" />
        </button>
      </section>

      <section class="sec">
        <h4>自定义图片</h4>
        <div class="custom-row">
          <button class="custom-btn" :disabled="busy" @click="fileEl?.click()">
            <Icon :name="busy ? 'clock' : 'image'" :size="20" />
            <span>{{ busy ? '处理中…' : '从相册选择' }}</span>
            <input ref="fileEl" type="file" accept="image/*" hidden @change="onFile" />
          </button>
        </div>
        <p class="tip">图片只保存在本机，会自动压缩到 1600px 以内</p>
      </section>

      <section v-for="g in groups" :key="g.color" class="sec">
        <h4>{{ g.name }}</h4>
        <div class="g-grid">
          <button
            v-for="p in g.items"
            :key="p.key"
            class="g-cell"
            :class="{ active: isPresetActive(p) }"
            :style="{ background: p.css }"
            :aria-label="`${g.name} · ${p.tone}`"
            @click="pickPreset(p)"
          >
            <Icon v-if="isPresetActive(p)" name="check" :size="18" :stroke="2.8" :class="{ dark: !p.key.endsWith('-soft') }" />
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.bg-page {
  position: fixed; inset: 0; z-index: 110;
  background: var(--bg);
  display: flex; flex-direction: column;
  animation: pageIn 0.22s ease;
  overflow: hidden;
}
@keyframes pageIn { from { opacity: 0; transform: translateX(12px); } to { opacity: 1; transform: none; } }

.bg-top {
  position: relative;
  display: flex; align-items: center; justify-content: space-between;
  padding: calc(var(--safe-top) + 12px) 16px 10px;
  flex: none; border-bottom: 1px solid var(--border);
}
.back { display: inline-flex; align-items: center; gap: 2px; color: var(--accent); font-size: 15px; font-weight: 500; padding: 6px 4px 6px 0; }
/* 标题绝对居中，不受左右按钮宽度影响 */
.title { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: 16px; font-weight: 600; pointer-events: none; }
.done { color: var(--accent); font-size: 15px; font-weight: 600; padding: 6px 0 6px 8px; }

.bg-body {
  flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch;
  padding: 8px 16px calc(var(--safe-bottom) + 24px);
}
.sec h4 {
  margin: 14px 2px 8px; font-size: 12px; font-weight: 600;
  color: var(--text-tertiary); letter-spacing: 0.04em;
}
.default-card {
  display: flex; align-items: center; gap: 12px; width: 100%;
  padding: 14px; border-radius: var(--radius-md);
  box-shadow: inset 0 0 0 1px var(--border);
  text-align: left; transition: box-shadow 0.12s, transform 0.12s;
}
.default-card:active { transform: scale(0.985); }
.default-card.active { box-shadow: inset 0 0 0 2px var(--text); }
.default-disc {
  width: 42px; height: 42px; border-radius: 50%; flex: none;
  background: var(--accent); color: #fff;
  display: inline-flex; align-items: center; justify-content: center;
  box-shadow: var(--shadow-sm);
}
.default-text { flex: 1; min-width: 0; }
.default-title { font-size: 14px; font-weight: 600; color: var(--text); }
.default-desc { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }
.default-check { color: var(--text); flex: none; }

.custom-row { display: flex; gap: 8px; }
.custom-btn {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
  height: 44px; border-radius: var(--radius-sm);
  background: var(--bg-sunken); color: var(--text); font-size: 13px; font-weight: 500;
}
.custom-btn:active { background: var(--bg-elevated); }
.custom-btn.ghost { flex: none; padding: 0 14px; color: var(--holiday); }
.tip { margin: 8px 2px 0; font-size: 11px; color: var(--text-tertiary); line-height: 1.5; }

.g-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.g-cell {
  height: 64px; border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  color: #fff; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
  transition: transform 0.12s, box-shadow 0.12s;
}
.g-cell:active { transform: scale(0.97); }
.g-cell.active { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--text); }
.g-cell .icon.dark { color: var(--text); }
</style>
