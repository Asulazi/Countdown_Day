<script setup>
/**
 * 更新说明弹层：新版本首次打开时显示，关闭后同版本不再弹
 * 版本号存 localStorage['countdown-seen-changelog']，与 APP_VERSION 比对
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { CHANGELOG, TYPE_LABEL, APP_VERSION } from '../data/changelog.js'
import Icon from './Icon.vue'
import { lockBodyScroll, blockBackdropTouchMove } from '../lib/scrollLock.js'

const emit = defineEmits(['close'])

const SEEN_KEY = 'countdown-seen-changelog'
const PREVIEW_COUNT = 2
// 默认只展示最近 2 个版本，避免弹层过长；可展开全部，也可再收起
const expanded = ref(false)
const visible = computed(() => (expanded.value ? CHANGELOG : CHANGELOG.slice(0, PREVIEW_COUNT)))
const hiddenCount = computed(() => Math.max(0, CHANGELOG.length - PREVIEW_COUNT))

function toggleExpanded() {
  expanded.value = !expanded.value
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, APP_VERSION)
  } catch { /* 隐私模式等 */ }
}

function close() {
  markSeen()
  emit('close')
}

/** 锁定背景滚动（公共实现见 lib/scrollLock.js） */
let unlock = null
onMounted(() => {
  unlock = lockBodyScroll()
  window.addEventListener('keydown', onKey)
})
function onKey(e) {
  if (e.key === 'Escape') close()
}
onBeforeUnmount(() => {
  unlock?.()
  unlock = null
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="sheet-backdrop" @click.self="close" @touchmove="blockBackdropTouchMove">
    <div class="sheet cl-sheet" role="dialog" aria-modal="true" aria-label="更新说明">
      <div class="sheet-handle"></div>
      <div class="sheet-header">
        <div class="sheet-title">
          <h2>更新说明</h2>
          <span class="ver-badge">v{{ APP_VERSION }}</span>
        </div>
        <button class="icon-btn ghost" aria-label="关闭" @click="close"><Icon name="close" :size="20" /></button>
      </div>

      <div class="sheet-body cl-body">
        <p class="cl-lead">已更新到最新版本，这次带来了：</p>

        <section v-for="v in visible" :key="v.version" class="cl-version">
          <header class="cl-head">
            <span class="cl-ver tnum">v{{ v.version }}</span>
            <span class="cl-date tnum">{{ v.date }}</span>
          </header>
          <ul class="cl-highlights">
            <li v-for="h in v.highlights" :key="h"><Icon name="sparkles" :size="13" />{{ h }}</li>
          </ul>
          <ul class="cl-items">
            <li v-for="(it, i) in v.items" :key="i">
              <span class="cl-type" :class="it.type">{{ TYPE_LABEL[it.type] || it.type }}</span>
              <span class="cl-text">{{ it.text }}</span>
            </li>
          </ul>
        </section>
      </div>

      <div class="sheet-footer cl-footer">
        <button v-if="hiddenCount > 0" class="cl-more" :aria-expanded="expanded" @click="toggleExpanded">
          <template v-if="expanded">收起更早的 {{ hiddenCount }} 个版本<Icon name="chevron-up" :size="14" /></template>
          <template v-else>查看更早的 {{ hiddenCount }} 个版本<Icon name="chevron-down" :size="14" /></template>
        </button>
        <button class="btn primary block" @click="close">知道了</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cl-sheet { max-height: 86dvh; }
.sheet-title { display: flex; align-items: center; gap: 10px; }
.cl-body { gap: 12px; padding-top: 2px; }
.cl-lead { margin: 0 0 2px; font-size: 13px; color: var(--text-secondary); }
.ver-badge {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 999px;
  background: var(--accent-soft); color: var(--accent-deep); font-size: 11px; font-weight: 600;
  font-variant-numeric: tabular-nums;
}
/* 每个版本一张独立卡片 */
.cl-version {
  display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 12px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-md, 14px);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}
.cl-head { display: flex; align-items: baseline; gap: 10px; padding-bottom: 8px; border-bottom: 1px dashed var(--border); }
.cl-ver { font-size: 16px; font-weight: 700; color: var(--text); }
.cl-date { font-size: 12px; color: var(--text-tertiary); }
.cl-highlights { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; }
.cl-highlights li {
  display: flex; align-items: flex-start; gap: 6px;
  font-size: 13px; font-weight: 500; color: var(--accent-deep); line-height: 1.5;
}
.cl-highlights .icon { flex: none; margin-top: 3px; }
.cl-items { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; }
.cl-items li { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; line-height: 1.55; }
.cl-type {
  flex: none; margin-top: 2px;
  height: 18px; padding: 0 6px; border-radius: 5px;
  font-size: 10px; font-weight: 600; line-height: 18px; letter-spacing: 0.02em;
  background: var(--bg-sunken); color: var(--text-secondary);
}
.cl-type.feat { background: var(--rest-soft); color: var(--rest); }
.cl-type.fix { background: var(--accent-soft); color: var(--accent-deep); }
.cl-type.perf { background: var(--work-soft); color: var(--work); }
.cl-type.changed { background: var(--bg-sunken); color: var(--text-secondary); }
.cl-text { flex: 1; min-width: 0; color: var(--text); }
.cl-more {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  align-self: center; padding: 8px 14px; border-radius: 999px;
  background: var(--bg-sunken); color: var(--text-secondary); font-size: 12px; font-weight: 500;
}
.cl-more:active { transform: scale(0.97); }
/* 底部：展开/收起放在「知道了」上方，固定可见、不遮挡内容 */
.cl-footer { flex-direction: column; gap: 6px; }
.cl-footer .cl-more { margin-bottom: 2px; }
</style>