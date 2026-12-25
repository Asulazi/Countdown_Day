<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { store, computedEvents, archivedEvents, hiddenEvents, sortEvents, categoryOf } from '../store.js'
import Icon from './Icon.vue'
import { resolveEventColor, resolveEventIcon, resolveEventIconStyle } from '../data/eventIcons.js'

defineEmits(['open'])

const filter = ref('all') // all | future | past | today | archived | hidden
const categoryFilter = ref('all')
const sortMode = ref('default')
const showSearch = ref(false)
const keyword = ref('')

const FILTERS = [
  { value: 'all', label: '全部' },
  { value: 'today', label: '今天' },
  { value: 'future', label: '未来' },
  { value: 'past', label: '过去' }
]
const SORTS = [
  { value: 'default', label: '默认' },
  { value: 'created', label: '创建' },
  { value: 'workday', label: '工作日' },
  { value: 'name', label: '名称' }
]

const isArchivedView = computed(() => filter.value === 'archived')
const isHiddenView = computed(() => filter.value === 'hidden')

const counts = computed(() => {
  const list = computedEvents.value
  return {
    all: list.length,
    today: list.filter((x) => x.info.isToday).length,
    future: list.filter((x) => x.info.natural > 0).length,
    past: list.filter((x) => x.info.natural < 0).length,
    archived: archivedEvents.value.length,
    hidden: hiddenEvents.value.length
  }
})

const list = computed(() => {
  if (isArchivedView.value || isHiddenView.value) {
    const src = isHiddenView.value ? hiddenEvents.value : archivedEvents.value
    const arr = [...src].sort((a, b) => (b.event.updatedAt || 0) - (a.event.updatedAt || 0))
    const k = keyword.value.trim().toLowerCase()
    return k ? arr.filter((x) => `${x.event.title} ${x.event.note || ''}`.toLowerCase().includes(k)) : arr
  }
  let arr = computedEvents.value
  if (filter.value === 'today') arr = arr.filter((x) => x.info.isToday)
  else if (filter.value === 'future') arr = arr.filter((x) => x.info.natural > 0)
  else if (filter.value === 'past') arr = arr.filter((x) => x.info.natural < 0)
  if (categoryFilter.value !== 'all') arr = arr.filter((x) => x.event.category === categoryFilter.value)
  const k = keyword.value.trim().toLowerCase()
  if (k) arr = arr.filter((x) => `${x.event.title} ${x.event.note || ''}`.toLowerCase().includes(k))
  return sortEvents(arr, sortMode.value)
})

const sortLabel = computed(() => SORTS.find((s) => s.value === sortMode.value)?.label || '默认')

function headline(x) {
  const { info } = x
  if (info.isToday) return '就是今天'
  const n = Math.abs(info.natural)
  if (info.natural > 0) return n === 1 ? '明天' : `还有 ${n} 天`
  return n === 1 ? '昨天' : `已过 ${n} 天`
}

function workdayLine(x) {
  const { info } = x
  if (info.workdays == null) return ''
  const n = Math.abs(info.workdays)
  if (n === 0) return info.natural > 0 ? '目标日非工作日' : '今天'
  return info.workdays > 0 ? `${n} 个工作日` : `已过 ${n} 个工作日`
}

function repeatLabel(event) {
  return { yearly: '每年', monthly: '每月', weekly: '每周', 'lunar-yearly': '农历每年' }[event.repeat] || ''
}

function cycleSort() {
  const i = SORTS.findIndex((s) => s.value === sortMode.value)
  sortMode.value = SORTS[(i + 1) % SORTS.length].value
}

/** 事件展示色 / 图标（事件自带优先，否则用分类的） */
function eventColor(e) {
  return resolveEventColor(e, categoryOf(e))
}
function eventIcon(e) {
  return resolveEventIcon(e, categoryOf(e))
}
function eventIconStyle(e) {
  return resolveEventIconStyle(e)
}

/** 主数字右侧的单位文案 */
function unitLabel(x) {
  if (x.info.primaryIsWorkday) return '个工作日'
  if (x.info.isToday) return '天 · 就是今天'
  if (x.info.natural === 1) return '天 · 明天'
  if (x.info.natural === -1) return '天 · 昨天'
  return x.info.natural > 0 ? '天' : '天 · 已过'
}

function weekdayLabel(key) {
  return '周' + '日一二三四五六'[new Date(key + 'T00:00:00').getDay()]
}

// 切到归档/隐藏视图时关闭分类筛选（这两个列表按更新时间排）
watch([isArchivedView, isHiddenView], ([a, h]) => {
  if (a || h) categoryFilter.value = 'all'
})
// 归档/隐藏列表被清空（比如恢复了一条后没有了）时自动回到「全部」，避免停在空列表
watch(
  () => (isHiddenView.value ? hiddenEvents.value.length : isArchivedView.value ? archivedEvents.value.length : -1),
  (n) => {
    if (n === 0) filter.value = 'all'
  }
)
/** 检测筛选条是否已吸顶（top 到达标题栏下沿），用于加分隔线与阴影 */
const filtersEl = ref(null)
const filtersStuck = ref(false)
let stuckRo = null
function checkStuck() {
  const el = filtersEl.value
  if (!el) return
  const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0
  filtersStuck.value = el.getBoundingClientRect().top <= top + 1
}
onMounted(() => {
  checkStuck()
  window.addEventListener('scroll', checkStuck, { passive: true })
  if (typeof ResizeObserver !== 'undefined' && filtersEl.value) {
    stuckRo = new ResizeObserver(checkStuck)
    stuckRo.observe(filtersEl.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', checkStuck)
  stuckRo?.disconnect()
})
</script>

<template>
  <div class="home">
    <div v-if="showSearch" class="search-bar">
      <Icon name="search" :size="18" />
      <input v-model="keyword" type="search" placeholder="搜索标题或备注" ref="searchInput" />
      <button class="icon-btn ghost" style="width:32px;height:32px" @click="showSearch = false; keyword = ''">
        <Icon name="close" :size="16" />
      </button>
    </div>

    <div ref="filtersEl" class="filters-sticky" :class="{ 'is-stuck': filtersStuck }">
      <div class="rail">
        <button
          v-for="f in FILTERS"
          :key="f.value"
          class="pill"
          :class="{ active: filter === f.value }"
          @click="filter = f.value"
        >{{ f.label }} <span class="count">{{ counts[f.value] }}</span></button>
        <button
          class="pill archived-pill"
          :class="{ active: isArchivedView }"
          @click="filter = isArchivedView ? 'all' : 'archived'"
        >
          <Icon name="archive" :size="13" />归档 <span class="count">{{ counts.archived }}</span>
        </button>
        <button
          class="pill archived-pill"
          :class="{ active: isHiddenView }"
          @click="filter = isHiddenView ? 'all' : 'hidden'"
        >
          <Icon name="eye-off" :size="13" />隐藏 <span class="count">{{ counts.hidden }}</span>
        </button>
        <button class="pill" :class="{ active: sortMode !== 'default' }" @click="cycleSort">
          <Icon name="sort" :size="14" />{{ sortLabel }}
        </button>
      </div>

      <div v-if="store.categories.length && !isArchivedView && !isHiddenView" class="rail">
        <button class="pill small" :class="{ active: categoryFilter === 'all' }" @click="categoryFilter = 'all'">全部分类</button>
        <button
          v-for="c in store.categories"
          :key="c.key"
          class="pill small"
          :class="{ active: categoryFilter === c.key }"
          @click="categoryFilter = categoryFilter === c.key ? 'all' : c.key"
        >
          <span class="cat-dot" :style="{ background: c.color }"></span>{{ c.name }}
        </button>
      </div>
    </div>

    <div v-if="isArchivedView" class="archived-tip">
      <Icon name="info" :size="14" />
      <span>归档的日子不计入倒数统计，点击卡片可「取消归档」恢复</span>
    </div>
    <div v-else-if="isHiddenView" class="archived-tip">
      <Icon name="info" :size="14" />
      <span>隐藏的日子不在首页显示，点击卡片可「取消隐藏」恢复</span>
    </div>

    <div v-if="!list.length" class="empty">
      <div class="icon-wrap"><Icon name="archive" v-if="isArchivedView" :size="30" /><Icon name="eye-off" v-else-if="isHiddenView" :size="30" /><Icon name="calendar" v-else :size="30" /></div>
      <h3>{{ isArchivedView ? '没有归档的日子' : isHiddenView ? '没有隐藏的日子' : store.events.length ? '没有符合条件的日子' : '还没有倒数日' }}</h3>
      <p>{{ isArchivedView ? '编辑某个日子点「归档」就会出现在这里' : isHiddenView ? '点开某个日子点「隐藏」就会出现在这里' : store.events.length ? '换个筛选条件试试' : '点右上角 + 记录第一个重要日子' }}</p>
    </div>

    <article
      v-for="x in list"
      :key="x.event.id"
      class="event-card"
      :class="{ past: x.info.natural < 0, today: x.info.isToday, pinned: x.event.pinned, archived: x.event.archived, hidden: x.event.hidden }"
      @click="$emit('open', x.event)"
    >
      <div class="card-left">
        <span class="event-icon" :class="{ 'is-color': eventIconStyle(x.event) === 'color' }" :style="{ background: eventColor(x.event) }"><Icon :name="eventIcon(x.event)" :size="20" :stroke="1.9" :variant="eventIconStyle(x.event)" /></span>
      </div>
      <div class="card-main">
        <div class="card-title-row">
          <span class="card-title">{{ x.event.title }}</span>
          <span v-if="x.event.archived" class="archived-badge"><Icon name="archive" :size="11" />已归档</span>
          <span v-if="x.event.pinned" class="pin-badge"><Icon name="pin" :size="12" /></span>
          <span v-if="repeatLabel(x.event)" class="repeat-badge"><Icon name="repeat" :size="11" />{{ repeatLabel(x.event) }}</span>
          <span v-if="x.info.estimated" class="warn-badge" title="部分年份节假日数据缺失">估算</span>
        </div>
        <div class="card-date">
          <Icon name="calendar" :size="13" />
          <span>{{ x.info.target.slice(0, 4) === store.today.slice(0, 4) ? x.info.target.slice(5) : x.info.target }}</span>
          <span class="dot">·</span>
          <span>{{ weekdayLabel(x.info.target) }}</span>
          <span v-if="x.info.adjustedTarget !== x.info.target" class="adjust">→ 顺延 {{ x.info.adjustedTarget.slice(5) }}</span>
        </div>
        <div class="card-numbers">
          <div class="num-block">
            <span class="num" :class="{ 'num-work': x.info.primaryIsWorkday }">{{ x.info.primaryNumber }}</span>
            <span class="num-unit">{{ unitLabel(x) }}</span>
          </div>
          <div v-if="x.info.workdays != null && !x.info.primaryIsWorkday" class="num-sub">
            <Icon name="briefcase" :size="12" />{{ workdayLine(x) }}
          </div>
          <div v-else-if="x.info.workdays != null && x.info.primaryIsWorkday" class="num-sub">
            <Icon name="calendar" :size="12" />{{ headline(x) }}
          </div>
        </div>
        <div class="card-foot">
          <span class="cat-name">{{ categoryOf(x.event).name }}</span>
          <span v-if="x.event.note" class="note">{{ x.event.note }}</span>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.home { display: flex; flex-direction: column; gap: 12px; }
/* 两行筛选吸顶：负外边距抵消 .content 的左右内边距，让吸顶背景铺满整行 */
.filters-sticky {
  position: sticky;
  top: var(--topbar-h, 0px);
  z-index: 15;
  margin: 0 -20px;
  padding: 6px 20px 8px;
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 1px 0 transparent;
  transition: box-shadow 0.2s;
}
/* 吸顶后加一条细分隔线，和下面滑过的卡片分层 */
.filters-sticky.is-stuck {
  box-shadow: 0 1px 0 var(--border), 0 8px 20px -12px rgba(0, 0, 0, 0.18);
}
.search-bar {
  display: flex; align-items: center; gap: 10px;
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: 12px; padding: 4px 6px 4px 14px; color: var(--text-tertiary);
}
.search-bar input { background: transparent; border: none; padding: 8px 0; }
.count { font-size: 11px; opacity: 0.7; margin-left: 2px; }
.cat-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.archived-pill { gap: 5px; }

.archived-tip {
  display: flex; gap: 8px; align-items: flex-start;
  padding: 10px 12px; border-radius: var(--radius-sm);
  background: var(--bg-sunken); color: var(--text-secondary);
  font-size: 12px; line-height: 1.5;
}
.archived-tip .icon { flex: none; margin-top: 1px; }

.event-card {
  display: flex; gap: 14px; align-items: flex-start;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  box-shadow: var(--shadow-sm);
  transition: transform 0.12s;
  position: relative;
  overflow: hidden;
}
.event-card:active { transform: scale(0.99); }
.event-card.today { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft), var(--shadow-sm); }
.event-card.archived, .event-card.hidden { opacity: 0.78; box-shadow: none; }
.card-left { flex: none; display: flex; padding-top: 2px; }
.event-icon.is-color { background: var(--bg-elevated) !important; color: var(--text); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 18%, transparent); }
.event-icon {
  width: 42px; height: 42px; border-radius: 50%; color: #fff; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
}
.card-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.card-title-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.card-title { font-size: 16px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 56%; }
.pin-badge, .repeat-badge, .warn-badge, .archived-badge {
  display: inline-flex; align-items: center; gap: 3px; height: 20px; padding: 0 7px;
  border-radius: 6px; font-size: 11px; font-weight: 500;
}
.pin-badge { color: var(--accent); background: var(--accent-soft); }
.repeat-badge { color: var(--text-secondary); background: var(--bg-sunken); }
.warn-badge { color: var(--warning); background: var(--warning-soft); }
.archived-badge { color: var(--text-secondary); background: var(--bg-sunken); }
.card-date {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  font-size: 12px; color: var(--text-secondary); font-variant-numeric: tabular-nums;
}
.card-date .dot { opacity: 0.5; }
.card-date .adjust { color: var(--work); }
.card-numbers { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-top: 2px; }
.num-block { display: flex; align-items: baseline; gap: 6px; }
.num { font-size: 34px; font-weight: 700; letter-spacing: -0.03em; line-height: 1; color: var(--accent); font-variant-numeric: tabular-nums; }
.event-card.past .num { color: var(--text-tertiary); }
.num-work { color: var(--work) !important; }
.num-unit { font-size: 13px; color: var(--text-secondary); font-weight: 500; }
.num-sub {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 12px; color: var(--text-secondary);
  background: var(--bg-sunken); padding: 5px 10px; border-radius: 999px;
  font-variant-numeric: tabular-nums;
}
.card-foot { display: flex; gap: 10px; align-items: center; font-size: 12px; color: var(--text-tertiary); min-width: 0; }
.cat-name { font-weight: 500; color: var(--text-secondary); }
.note { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
