<script setup>
import { ref, computed } from 'vue'
import { store, updateSetting, exportBackup, importBackup, importValidated, showToast, seedSampleEventsIfEmpty, reloadEvents, checkHolidayUpdates } from '../store.js'
import { db } from '../db/index.js'
import { APP_VERSION, CHANGELOG } from '../data/changelog.js'
import ChangelogSheet from './ChangelogSheet.vue'
import Icon from './Icon.vue'

const fileInput = ref(null)
const xlsxInput = ref(null)
const importing = ref(false)
const importErrors = ref([])      // Excel 导入校验错误（非空时显示错误面板）
const importWarnings = ref([])
const exportingXlsx = ref(false)
const changelogOpen = ref(false)
const clearing = ref(false)
const clearingText = ref('')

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
/**
 * 清理缓存并检查更新（不动 IndexedDB 里的倒数日数据）
 *  1) 删除 Cache Storage 里本应用自己写的旧运行时缓存
 *  2) 让 Service Worker 绕过浏览器缓存直接向服务器检查新版本
 *  3) 有新版本：等新 SW 真正激活、接管页面后，由 main.js 的 controllerchange 监听自动刷新
 *     无新版本：刷新一次，让界面重新加载
 */
async function clearCache() {
  if (clearing.value) return
  clearing.value = true
  clearingText.value = '正在清理…'
  try {
    if (!('serviceWorker' in navigator)) throw new Error('unsupported')
    const removed = await clearStaleCaches()
    clearingText.value = '正在检查更新…'
    const updated = await checkForUpdate()
    if (updated) {
      clearingText.value = '发现新版本，正在更新…'
      return // controllerchange 监听器会负责刷新
    }
    clearingText.value = '已清理，正在刷新…'
    if (removed) showToast(`已清理 ${removed} 项旧缓存，正在刷新`, 2600)
    await sleep(400)
    location.reload()
  } catch {
    clearingText.value = ''
    showToast('当前环境不支持清理缓存（请用「添加到主屏幕」后的 App 使用）', 3200)
  } finally {
    clearing.value = false
  }
}

/** 删除 Cache Storage 中本应用的旧运行时缓存（保留 workbox 预缓存，由 SW 自己维护） */
async function clearStaleCaches() {
  if (!('caches' in window)) return 0
  const keys = await caches.keys()
  let removed = 0
  for (const k of keys) {
    if (!k.startsWith('countdown-')) continue
    await caches.delete(k)
    removed += 1
  }
  return removed
}

/**
 * 让 SW 向服务器检查更新；返回是否发现新版本（发现后由 main.js 的 controllerchange 自动刷新）
 */
async function checkForUpdate() {
  const base = import.meta.env.BASE_URL
  const reg = await navigator.serviceWorker.getRegistration(base) || (await navigator.serviceWorker.register(`${base}sw.js`))
  try {
    await Promise.race([reg.update(), sleep(15000)])
  } catch {
    return false // 离线：当作无更新，走普通刷新
  }
  // update() 返回后，新 SW 若存在会出现在 reg.installing；skipWaiting 会让它很快 activated 并接管
  const worker = reg.installing || reg.waiting
  if (!worker) return false
  const hadController = !!navigator.serviceWorker.controller
  // 等新 SW 安装完成
  await new Promise((resolve) => {
    if (worker.state === 'installed' || worker.state === 'activated') return resolve()
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' || worker.state === 'activated') resolve()
    })
    setTimeout(resolve, 15000)
  })
  if (hadController) {
    // 有旧 SW 在控制：新 SW 默认会 waiting，skipWaiting 会跳过等待 → controllerchange
    worker.postMessage({ type: 'SKIP_WAITING' })
    return true
  }
  // 没有旧 SW（首次安装）：新 SW 激活后接管页面也会触发 controllerchange → 自动刷新
  return true
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)) }

async function copyImportErrors() {
  const text = importErrors.value.map((e, i) => `${i + 1}. ${e}`).join('\n')
  try {
    await navigator.clipboard.writeText(text)
    showToast(`已复制 ${importErrors.value.length} 条问题`)
  } catch {
    showToast('复制失败，请手动截图', 3000)
  }
}

const themeLabel = computed(() => ({ auto: '跟随系统', light: '浅色', dark: '深色' }[store.settings.theme] || '跟随系统'))

function setTheme(t) {
  updateSetting('theme', t)
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function dateStamp() {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

/** JSON 完整备份：含分类、设置、节假日缓存等全部状态 */
async function doExport() {
  const data = await exportBackup()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  download(blob, `倒数日备份-${dateStamp()}.json`)
  showToast('已导出完整备份（JSON）')
}

/** Excel 导出：事件 + 日历备注，方便在电脑上批量编辑 */
async function doExportXlsx() {
  exportingXlsx.value = true
  try {
    const { exportToXlsx } = await import('../lib/excel.js')
    const blob = await exportToXlsx()
    download(blob, `倒数日-${dateStamp()}.xlsx`)
    showToast('已导出 Excel')
  } catch (err) {
    console.error(err)
    showToast('导出失败：' + (err?.message || err))
  } finally {
    exportingXlsx.value = false
  }
}

async function doDownloadTemplate() {
  const { buildTemplateBlob } = await import('../lib/excel.js')
  const blob = buildTemplateBlob(store.today)
  download(blob, '倒数日导入模板.xlsx')
  showToast('模板已下载')
}

function pickFile() {
  fileInput.value?.click()
}

function pickXlsx() {
  xlsxInput.value?.click()
}

/** 导入确认：列出前几条，避免误导入 */
function confirmImport(lines, label) {
  const preview = lines.slice(0, 5).map((l) => '· ' + l).join('\n')
  const more = lines.length > 5 ? `\n…等 ${lines.length} 条` : ''
  return confirm(`将导入 ${lines.length} ${label}：\n${preview}${more}\n\n是否继续？`)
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

async function onXlsxFile(e) {
  const f = e.target.files?.[0]
  if (!f) return
  importing.value = true
  try {
    const buf = await f.arrayBuffer()
    const { parseImportXlsx } = await import('../lib/excel.js')
    const { events, dayNotes, errors, warnings } = await parseImportXlsx(buf, { today: store.today })
    if (errors.length) {
      importErrors.value = errors
      importWarnings.value = warnings || []
      return
    }
    if (warnings?.length) showToast(warnings[0], 3600)
    if (!events.length && !dayNotes.length) {
      showToast('文件里没有可导入的数据')
      return
    }
    const lines = [
      ...events.map((x) => `${x.title}（${x.date}）`),
      ...(dayNotes.length ? [`日历备注 ${dayNotes.length} 条`] : [])
    ]
    if (!confirmImport(lines, '条记录')) return
    const r = await importValidated({ events, dayNotes }, { append: true })
    showToast(r.skipped ? `已导入 ${r.added} 条，跳过重复 ${r.skipped} 条` : `已导入 ${r.added} 条`)
  } catch (err) {
    console.error(err)
    showToast('导入失败：' + (err?.message || err))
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
      <h3 class="section-title">Excel 表格</h3>
      <div class="card">
        <button class="row" @click="doExportXlsx">
          <div class="row-main"><span class="row-title">导出为 Excel</span><span class="row-desc">事件与日历备注导出成表格，可在电脑上批量编辑</span></div>
          <Icon name="download" :size="18" />
        </button>
        <button class="row" @click="pickXlsx">
          <div class="row-main"><span class="row-title">从 Excel 导入</span><span class="row-desc">按模板批量导入，自动校验；同标题同日期会跳过</span></div>
          <Icon name="upload" :size="18" />
        </button>
        <button class="row" @click="doDownloadTemplate">
          <div class="row-main"><span class="row-title">下载导入模板</span><span class="row-desc">含示例与「字段说明」工作表</span></div>
          <Icon name="file" :size="18" />
        </button>
        <input ref="xlsxInput" type="file" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden @change="onXlsxFile" />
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
      <h3 class="section-title">关于</h3>
      <div class="card">
        <button class="row" @click="changelogOpen = true">
          <div class="row-main">
            <span class="row-title">倒数日 <span class="ver-inline tnum">v{{ appVersion }}</span></span>
            <span class="row-desc">更新于 {{ lastRelease }} · 共 {{ releaseCount }} 个版本，点击查看更新说明</span>
          </div>
          <Icon name="chevron-right" :size="16" />
        </button>
        <button class="row" :disabled="clearing" @click="clearCache">
          <div class="row-main">
            <span class="row-title">清理缓存并检查更新</span>
            <span class="row-desc">{{ clearing ? clearingText : '更新后看不到新界面时点这里，会自动刷新到最新版本；不会删除倒数日数据' }}</span>
          </div>
          <Icon :name="clearing ? 'clock' : 'refresh'" :size="18" :class="{ spinning: clearing }" />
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
      <h3 class="section-title">备份与恢复</h3>
      <div class="card">
        <button class="row" @click="doExport">
          <div class="row-main"><span class="row-title">导出完整备份</span><span class="row-desc">JSON，含分类、设置、节假日缓存，用于换机恢复</span></div>
          <Icon name="download" :size="18" />
        </button>
        <button class="row" @click="pickFile">
          <div class="row-main"><span class="row-title">恢复备份</span><span class="row-desc">选择之前导出的 JSON，合并导入</span></div>
          <Icon name="upload" :size="18" />
        </button>
        <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onFile" />
      </div>
    </section>

    <p class="about">
      倒数日 v{{ appVersion }} · 纯本地 PWA<br />
      节假日数据：<a href="https://github.com/NateScarlet/holiday-cn" target="_blank" rel="noopener">holiday-cn</a>（MIT）
    </p>

    <!-- Excel 导入校验失败：整批拒绝 + 逐条列出错误（可复制） -->
    <div v-if="importErrors.length" class="sheet-backdrop import-err-backdrop" @click.self="importErrors = []">
      <div class="import-err-card" role="dialog" aria-modal="true" aria-labelledby="import-err-title">
        <div class="import-err-head">
          <span class="import-err-icon"><Icon name="info" :size="20" /></span>
          <div class="import-err-title-wrap">
            <div id="import-err-title" class="import-err-title">发现 {{ importErrors.length }} 处问题，已取消导入</div>
            <div class="import-err-sub">未写入任何数据。请修正后重新导入：</div>
          </div>
        </div>
        <ul class="import-err-list">
          <li v-for="(e, i) in importErrors" :key="i"><span class="import-err-no">{{ i + 1 }}</span><span>{{ e }}</span></li>
        </ul>
        <div class="import-err-actions">
          <button class="btn secondary" @click="copyImportErrors">复制全部</button>
          <button class="btn primary" @click="importErrors = []">知道了</button>
        </div>
      </div>
    </div>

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
/* Excel 导入错误面板 */
.import-err-backdrop {
  position: fixed; inset: 0; z-index: 120;
  background: rgba(20, 16, 12, 0.45);
  -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px);
}
.import-err-card {
  position: absolute; left: 16px; right: 16px; bottom: calc(var(--safe-bottom) + 16px);
  max-height: 72vh; display: flex; flex-direction: column;
  background: var(--bg-elevated); border-radius: 18px; box-shadow: var(--shadow-lg);
  animation: errIn 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
}
@keyframes errIn { from { transform: translateY(24px); opacity: 0; } to { transform: none; opacity: 1; } }
.import-err-head { display: flex; gap: 12px; padding: 18px 18px 12px; align-items: flex-start; }
.import-err-icon {
  flex: none; width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center;
  background: var(--holiday-soft); color: var(--holiday);
}
.import-err-title { font-size: 16px; font-weight: 600; }
.import-err-sub { font-size: 12px; color: var(--text-tertiary); margin-top: 3px; }
.import-err-list {
  list-style: none; margin: 0; padding: 0 18px; overflow-y: auto; -webkit-overflow-scrolling: touch;
  border-top: 1px solid var(--border); flex: 1; min-height: 0;
}
.import-err-list li {
  display: flex; gap: 10px; padding: 11px 0; font-size: 13px; line-height: 1.5; color: var(--text);
  border-bottom: 1px solid var(--border);
}
.import-err-list li:last-child { border-bottom: none; }
.import-err-no {
  flex: none; width: 20px; height: 20px; border-radius: 50%; margin-top: 1px;
  background: var(--holiday-soft); color: var(--holiday); font-size: 11px; font-weight: 600;
  display: grid; place-items: center;
}
.import-err-actions { display: flex; gap: 10px; padding: 12px 18px calc(16px + var(--safe-bottom)); border-top: 1px solid var(--border); }
.import-err-actions .btn { flex: 1; }
.row:disabled { opacity: 0.6; cursor: default; }
.spinning { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.ver-inline {
  display: inline-flex; align-items: center; margin-left: 6px; height: 20px; padding: 0 7px; border-radius: 999px;
  background: var(--accent-soft); color: var(--accent-deep); font-size: 11px; font-weight: 600; vertical-align: middle;
}
</style>
