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

function isPresetActive(p) {
  return current.value?.type === 'gradient' && current.value.value === p.key
}

function pickPreset(p) {
  current.value = { type: 'gradient', value: p.key }
  emit('update', current.value)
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

function removeBg() {
  current.value = null
  emit('update', null)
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
      <span class="spacer"></span>
      <button class="done" @click="emit('close')">完成</button>
    </header>

    <div class="bg-body" data-scroll>
      <section class="sec">
        <h4>自定义图片</h4>
        <div class="custom-row">
          <button class="custom-btn" :disabled="busy" @click="fileEl?.click()">
            <Icon :name="busy ? 'clock' : 'image'" :size="20" />
            <span>{{ busy ? '处理中…' : '从相册选择' }}</span>
            <input ref="fileEl" type="file" accept="image/*" hidden @change="onFile" />
          </button>
          <button
            v-if="current?.type === 'image'"
            class="custom-btn ghost"
            @click="removeBg"
          >
            <Icon name="trash" :size="18" />
            <span>移除图片</span>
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
  display: flex; align-items: center; gap: 8px;
  padding: calc(var(--safe-top) + 12px) 16px 10px;
  flex: none; border-bottom: 1px solid var(--border);
}
.back { display: inline-flex; align-items: center; gap: 2px; color: var(--accent); font-size: 15px; font-weight: 500; padding: 6px 4px 6px 0; }
.title { font-size: 16px; font-weight: 600; margin-left: 4px; }
.spacer { flex: 1; }
.done { color: var(--accent); font-size: 15px; font-weight: 600; padding: 6px 0 6px 8px; }

.bg-body {
  flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch;
  padding: 8px 16px calc(var(--safe-bottom) + 24px);
}
.sec h4 {
  margin: 14px 2px 8px; font-size: 12px; font-weight: 600;
  color: var(--text-tertiary); letter-spacing: 0.04em;
}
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
