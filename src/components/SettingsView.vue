<script setup>
import { ref, computed } from 'vue'
import { store, updateSetting, exportBackup, importBackup, showToast, seedSampleEventsIfEmpty, reloadEvents, checkHolidayUpdates } from '../store.js'
import { db } from '../db/index.js'
import { APP_VERSION, CHANGELOG } from '../data/changelog.js'
import ChangelogSheet from './ChangelogSheet.vue'
import Icon from './Icon.vue'

const fileInput = ref(null)
const importing = ref(false)
const changelogOpen = ref(false)

const appVersion = computed(() => APP_VERSION)
/** 最近一次发布的日期（取 changelog 第一条） */
const lastRelease = computed(() => CHANGELOG[0]?.date || '')
const releaseCount = computed(() => CHANGELOG.length)

/** 各年份数据状态列表（按年份升序） */
const holidayYears = computed(() =>
  Object.entries(store.holidayStatus)
    .map(([year, s]) => ({ year, status: s }))
    .sort((a, b) => Number(a.year) - Number(b.year))
)
const HOLIDAY_STATUS_TEXT = { bundled: '已内置', online: '刚在线更新', cache: '已缓存', missing: '待国务院公布' }

async function refreshHolidays() {
  const r = await checkHolidayUpdates()
  if (r.still.length) showToast(`已是最新；${r.still.join('、')} 年安排尚未公布`)
  else showToast('节假日数据已是最新')
}
const themeLabel = computed(() => ({ auto: '跟随系统', light: '浅色', dark: '深色' }[store.settings.theme] || '跟随系统'))

function setTheme(t) {
  updateSetting('theme', t)
}

async function doExport() {
  const data = await exportBackup()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const d = new Date()
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  a.href = url
  a.download = `倒数日备份-${stamp}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  showToast('已导出备份')
}

function pickFile() {
  fileInput.value?.click()
}

async function onFile(e) {
  const f = e.target.files?.[0]
  if (!f) return
  importing.value = true
  try {
    const text = await f.text()
    const data = JSON.parse(text)
    if (!confirm('导入将合并到现有数据（同 ID 覆盖）。是否继续？\n点「取消」则不做任何更改。')) return
    await importBackup(data)
    showToast('导入成功')
  } catch (err) {
    showToast(err?.message || '导入失败')
  } finally {
    importing.value = false
    e.target.value = ''
  }
}

async function clearAll() {
  if (!confirm('确定清空全部数据？此操作不可撤销，建议先导出备份。')) return
  if (!confirm('再次确认：真的要清空所有倒数日吗？')) return
  await db.transaction('rw', db.events, db.categories, db.overrides, db.settings, async () => {
    await db.events.clear()
    await db.categories.clear()
    await db.overrides.clear()
    await db.settings.clear()
  })
  location.reload()
}

async function addSample() {
  const n = await db.events.count()
  if (n > 0) {
    showToast('已有数据，示例只在空库时添加')
    return
  }
  await seedSampleEventsIfEmpty()
  await reloadEvents()
  showToast('已添加示例')
}

const storageEstimate = ref('')
async function estimate() {
  try {
    if (navigator.storage?.estimate) {
      const { usage, quota } = await navigator.storage.estimate()
      const mb = (n) => (n / 1024 / 1024).toFixed(2) + ' MB'
      storageEstimate.value = `已用 ${mb(usage)} / 配额 ${mb(quota)}`
    }
  } catch {
    storageEstimate.value = ''
  }
}
estimate()
</script>

<template>
  <div class="settings">
    <section>
      <h3 class="section-title">外观</h3>
      <div class="card">
        <div class="row">
          <div class="row-main"><span class="row-title">主题</span><span class="row-desc">当前：{{ themeLabel }}</span></div>
          <div class="theme-switch">
            <button :class="{ active: store.settings.theme === 'auto' }" aria-label="跟随系统" @click="setTheme('auto')"><Icon name="sun-moon" :size="18" /></button>
            <button :class="{ active: store.settings.theme === 'light' }" aria-label="浅色" @click="setTheme('light')"><Icon name="sun" :size="18" /></button>
            <button :class="{ active: store.settings.theme === 'dark' }" aria-label="深色" @click="setTheme('dark')"><Icon name="moon" :size="18" /></button>
          </div>
        </div>
      </div>
    </section>

    <section>
      <h3 class="section-title">数据</h3>
      <div class="card">
        <button class="row" @click="doExport">
          <div class="row-main"><span class="row-title">导出备份</span><span class="row-desc">导出为 JSON 文件，建议定期保存</span></div>
          <Icon name="download" :size="18" />
        </button>
        <button class="row" @click="pickFile">
          <div class="row-main"><span class="row-title">导入备份</span><span class="row-desc">合并导入，同 ID 覆盖</span></div>
          <Icon name="upload" :size="18" />
        </button>
        <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onFile" />
        <div class="row">
          <div class="row-main"><span class="row-title">本地存储</span><span class="row-desc">{{ storageEstimate || '仅保存在本机浏览器数据库' }}</span></div>
        </div>
      </div>
    </section>

    <section>
      <h3 class="section-title">工作日规则</h3>
      <div class="card">
        <div class="row">
          <div class="row-main">
            <span class="row-title">法定节假日与调休</span>
            <span class="row-desc">国务院办公厅安排（holiday-cn），已加载 {{ holidayYears.length }} 个年份：{{ holidayYears[0]?.year }}–{{ holidayYears[holidayYears.length - 1]?.year }}</span>
          </div>
          <button class="btn sm secondary refresh-btn" :disabled="store.holidayChecking" @click="refreshHolidays">
            {{ store.holidayChecking ? '检查中…' : '检查更新' }}
          </button>
        </div>
        <div class="row holiday-years">
          <div class="row-main">
            <span class="row-title">各年份数据</span>
            <span class="row-desc">未公布的年份暂按周一至周五估算；数据一公布，打开 App 或点「检查更新」会自动拉取</span>
          </div>
          <div class="year-tags">
            <span v-for="y in holidayYears" :key="y.year" class="year-tag" :class="y.status">{{ y.year }} · {{ HOLIDAY_STATUS_TEXT[y.status] }}</span>
          </div>
        </div>
        <div class="row">
          <div class="row-main"><span class="row-title">手动覆盖</span><span class="row-desc">在「工作日」页点击日期设置</span></div>
          <span class="row-value">{{ Object.keys(store.overrides).length }} 条</span>
        </div>
      </div>
    </section>

    <section>
      <h3 class="section-title">其他</h3>
      <div class="card">
        <button class="row" @click="addSample">
          <div class="row-main"><span class="row-title">添加示例数据</span><span class="row-desc">仅在没有任何数据时可用</span></div>
          <Icon name="sparkles" :size="18" />
        </button>
        <button class="row" @click="clearAll">
          <div class="row-main"><span class="row-title danger">清空全部数据</span><span class="row-desc">不可撤销，请先导出备份</span></div>
          <Icon name="trash" :size="18" />
        </button>
      </div>
    </section>

    <section>
      <h3 class="section-title">关于</h3>
      <div class="card">
        <button class="row" @click="changelogOpen = true">
          <div class="row-main">
            <span class="row-title">倒数日 <span class="ver-inline tnum">v{{ appVersion }}</span></span>
            <span class="row-desc">更新于 {{ lastRelease }} · 共 {{ releaseCount }} 个版本，点击查看更新说明</span>
          </div>
          <Icon name="chevron-right" :size="16" />
        </button>
        <div class="row about-row">
          <div class="row-main">
            <span class="row-title">数据与隐私</span>
            <span class="row-desc">纯本地 PWA，所有数据只存在本机浏览器数据库，不上传、不联网同步</span>
          </div>
        </div>
        <div class="row about-row">
          <div class="row-main">
            <span class="row-title">节假日数据来源</span>
            <span class="row-desc">国务院办公厅公告，由 holiday-cn 自动抓取（MIT License）</span>
          </div>
        </div>
      </div>
    </section>

    <p class="about">
      倒数日 v{{ appVersion }} · 纯本地 PWA<br />
      节假日数据：<a href="https://github.com/NateScarlet/holiday-cn" target="_blank" rel="noopener">holiday-cn</a>（MIT）
    </p>

    <ChangelogSheet v-if="changelogOpen" @close="changelogOpen = false" />
  </div>
</template>

<style scoped>
.settings { display: flex; flex-direction: column; gap: 10px; }
.settings section { display: flex; flex-direction: column; gap: 6px; }
.theme-switch { display: flex; gap: 4px; background: var(--bg-sunken); padding: 3px; border-radius: 10px; }
.theme-switch button { width: 34px; height: 30px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--text-tertiary); }
.theme-switch button.active { background: var(--bg-elevated); color: var(--text); box-shadow: var(--shadow-sm); }
.row { width: 100%; text-align: left; cursor: pointer; }
.refresh-btn { flex: none; }
.holiday-years { flex-direction: column; align-items: stretch; gap: 8px; cursor: default; }
.year-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.year-tag {
  display: inline-flex; align-items: center; gap: 4px;
  height: 24px; padding: 0 9px; border-radius: 999px;
  font-size: 11px; font-weight: 500; font-variant-numeric: tabular-nums;
  background: var(--bg-sunken); color: var(--text-secondary);
  white-space: nowrap;
}
.year-tag.bundled, .year-tag.cache { background: var(--rest-soft); color: var(--rest); }
.year-tag.online { background: var(--accent-soft); color: var(--accent-deep); }
.year-tag.missing { background: var(--warning-soft); color: var(--warning); }
.row.danger .row-title { color: var(--holiday); }
.row-title.danger { color: var(--holiday); }
.about { text-align: center; font-size: 12px; color: var(--text-tertiary); line-height: 1.7; padding: 8px 0 0; }
.about-row { cursor: default; }
.ver-inline {
  display: inline-flex; align-items: center; margin-left: 6px; height: 20px; padding: 0 7px; border-radius: 999px;
  background: var(--accent-soft); color: var(--accent-deep); font-size: 11px; font-weight: 600; vertical-align: middle;
}
</style>
