<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { store, initStore } from './store.js'
import Icon from './components/Icon.vue'
import HomeView from './components/HomeView.vue'
import CalendarView from './components/CalendarView.vue'
import SettingsView from './components/SettingsView.vue'
import EventSheet from './components/EventSheet.vue'
import EventDetail from './components/EventDetail.vue'
import ChangelogSheet from './components/ChangelogSheet.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import { APP_VERSION, CHANGELOG } from './data/changelog.js'

const tab = ref('home')
const loaded = ref(false)
const editing = ref(null) // null | 'new' | event object
const sheetOpen = ref(false)
const changelogOpen = ref(false)
const detailEvent = ref(null) // 全屏详情页当前事件（null = 关闭）

/** 已看过的更新说明版本；首次安装（无记录）不弹，避免新用户一上来就看到更新日志 */
const SEEN_KEY = 'countdown-seen-changelog'
function shouldShowChangelog() {
  let seen = null
  try {
    seen = localStorage.getItem(SEEN_KEY)
  } catch { /* 隐私模式 */ }
  if (seen === null) {
    // 首次安装：直接标记为已看当前版本
    try { localStorage.setItem(SEEN_KEY, APP_VERSION) } catch { /* ignore */ }
    return false
  }
  return seen !== APP_VERSION
}

const topbarEl = ref(null)
let topbarRo = null
/** 把标题栏实际高度（保留两位小数，避免取整后与吸顶条之间露出细缝）写到 CSS 变量：筛选吸顶时要精确贴在它下沿（不同机型 safe-top 不同） */
function syncTopbarHeight() {
  const h = topbarEl.value?.getBoundingClientRect().height
  if (h) document.documentElement.style.setProperty('--topbar-h', `${+h.toFixed(2)}px`)
}

onMounted(async () => {
  await initStore()
  loaded.value = true
  if (shouldShowChangelog()) changelogOpen.value = true
  syncTopbarHeight()
  if (typeof ResizeObserver !== 'undefined' && topbarEl.value) {
    topbarRo = new ResizeObserver(syncTopbarHeight)
    topbarRo.observe(topbarEl.value)
  }
  window.addEventListener('resize', syncTopbarHeight)
})
onBeforeUnmount(() => {
  topbarRo?.disconnect()
  window.removeEventListener('resize', syncTopbarHeight)
})

function openChangelog() {
  changelogOpen.value = true
}

const title = computed(() => ({ home: '倒数日', calendar: '工作日日历', settings: '设置' }[tab.value]))
const subtitle = computed(() => {
  if (tab.value === 'home') {
    const future = store.events.filter((e) => !e.archived).length
    return `${store.today.slice(5).replace('-', '月')}日 · ${future} 个日子`
  }
  if (tab.value === 'calendar') return '法定节假日与调休补班'
  return '数据仅保存在本机'
})

function openNew() {
  editing.value = 'new'
  sheetOpen.value = true
}
/** 首页点卡片：先进全屏详情页 */
function openDetail(ev) {
  detailEvent.value = ev
}
/** 详情页点「编辑」：打开编辑弹层 */
function openEdit(ev) {
  editing.value = ev
  sheetOpen.value = true
}
function closeSheet() {
  sheetOpen.value = false
  editing.value = null
  // 从详情页进入编辑时，保存后回到详情页（详情页自行从 store 取最新数据）
}

defineExpose({ openChangelog })

watch(tab, () => {
  document.querySelector('.content')?.scrollTo?.({ top: 0 })
  window.scrollTo({ top: 0 })
})
</script>

<template>
  <div class="phone">
    <header ref="topbarEl" class="topbar">
      <div>
        <h1>{{ title }}</h1>
        <p class="sub">{{ subtitle }}</p>
      </div>
      <div class="topbar-actions">
        <button v-if="tab === 'home'" class="icon-btn accent" aria-label="新建倒数日" @click="openNew">
          <Icon name="plus" :size="22" />
        </button>
        <button v-else-if="tab === 'calendar'" class="icon-btn" aria-label="回到本月" @click="$refs.cal?.goToday?.()">
          <Icon name="calendar" :size="20" />
        </button>
      </div>
    </header>

    <main class="content">
      <div v-if="!loaded" class="empty">
        <div class="icon-wrap"><Icon name="calendar-clock" :size="32" /></div>
        <h3>正在加载</h3>
      </div>
      <HomeView v-else-if="tab === 'home'" @open="openDetail" />
      <CalendarView v-else-if="tab === 'calendar'" ref="cal" @open-event="openDetail" />
      <SettingsView v-else />
    </main>

    <nav class="tabbar">
      <button class="tab" :class="{ active: tab === 'home' }" @click="tab = 'home'">
        <Icon name="calendar" :size="22" />
        <span>倒数</span>
      </button>
      <button class="tab" :class="{ active: tab === 'calendar' }" @click="tab = 'calendar'">
        <Icon name="briefcase" :size="22" />
        <span>工作日</span>
      </button>
      <button class="tab" :class="{ active: tab === 'settings' }" @click="tab = 'settings'">
        <Icon name="settings" :size="22" />
        <span>设置</span>
      </button>
    </nav>

    <EventDetail
      v-if="detailEvent"
      :event="detailEvent"
      @close="detailEvent = null"
      @edit="openEdit"
    />
    <EventSheet v-if="sheetOpen" :event="editing" @close="closeSheet" />
    <ChangelogSheet v-if="changelogOpen" @close="changelogOpen = false" />
    <ConfirmDialog />

    <Transition name="toast">
      <div v-if="store.toast" class="toast">{{ store.toast }}</div>
    </Transition>
  </div>
</template>

<style scoped>
/* 过渡类里 transform 必须带上 translateX(-50%)，否则进出时会丢居中 */
.toast-enter-active, .toast-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(8px) scale(0.96); }
</style>
