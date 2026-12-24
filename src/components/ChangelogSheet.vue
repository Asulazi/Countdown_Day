<script setup>
/**
 * 更新说明弹层：新版本首次打开时显示，关闭后同版本不再弹
 * 版本号存 localStorage['countdown-seen-changelog']，与 APP_VERSION 比对
 */
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { CHANGELOG, TYPE_LABEL, APP_VERSION } from '../data/changelog.js'
import Icon from './Icon.vue'

const emit = defineEmits(['close'])

const SEEN_KEY = 'countdown-seen-changelog'
const showAll = ref(false)
// 只展示最近 2 个版本，避免弹层过长；「查看全部」展开
const visible = ref(CHANGELOG.slice(0, 2))

function expand() {
  showAll.value = true
  visible.value = CHANGELOG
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

/** 锁定背景滚动（与 EventSheet 同一套做法） */
let prevHtml = ''
let prevBody = ''
onMounted(() => {
  prevHtml = document.documentElement.style.overflow
  prevBody = document.body.style.overflow
  document.documentElement.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'
  document.body.classList.add('sheet-open')
  window.addEventListener('keydown', onKey)
})
function onKey(e) {
  if (e.key === 'Escape') close()
}
onBeforeUnmount(() => {
  document.documentElement.style.overflow = prevHtml
  document.body.style.overflow = prevBody
  document.body.classList.remove('sheet-open')
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="sheet-backdrop" @click.self="close">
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

        <button v-if="!showAll && CHANGELOG.length > visible.length" class="cl-more" @click="expand">
          查看更早的 {{ CHANGELOG.length - visible.length }} 个版本
          <Icon name="chevron-down" :size="14" />
        </button>
      </div>

      <div class="sheet-footer">
        <button class="btn primary block" @click="close">知道了</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cl-sheet { max-height: 86dvh; }
.cl-body { gap: 14px; padding-top: 2px; }
.cl-lead { margin: 0; font-size: 13px; color: var(--text-secondary); }
.ver-badge {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 999px;
  background: var(--accent-soft); color: var(--accent-deep); font-size: 11px; font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.cl-version { display: flex; flex-direction: column; gap: 8px; }
.cl-head { display: flex; align-items: baseline; gap: 10px; }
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
.cl-text { flex: 1; min-width: 0; color: var(--text); }
.cl-more {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  align-self: center; padding: 8px 14px; border-radius: 999px;
  background: var(--bg-sunken); color: var(--text-secondary); font-size: 12px; font-weight: 500;
}
.cl-more:active { transform: scale(0.97); }
</style>