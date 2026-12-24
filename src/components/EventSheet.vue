<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { store, reloadEvents, showToast } from '../store.js'
import { db } from '../db/index.js'
import { todayKey, isValidDateKey, formatCN, weekday, WEEKDAY_NAMES } from '../lib/date.js'
import { solarToLunar, lunarToNextSolar, lunarDateLabel } from '../lib/lunar.js'
import Icon from './Icon.vue'

const props = defineProps({ event: { type: [Object, String], default: null } })
const emit = defineEmits(['close'])

const isNew = computed(() => props.event === 'new' || !props.event)
const isArchived = computed(() => Boolean(props.event && props.event !== 'new' && props.event.archived))
const today = todayKey()

/** 农历模式下可选的重复方式：农历日期本身按年重复才有意义 */
const LUNAR_REPEATS = [
  { value: 'none', label: '仅一次' },
  { value: 'lunar-yearly', label: '每年农历' }
]
/** 公历模式的重复方式 */
const SOLAR_REPEATS = [
  { value: 'none', label: '不重复' },
  { value: 'yearly', label: '每年' },
  { value: 'monthly', label: '每月' },
  { value: 'weekly', label: '每周' },
  { value: 'lunar-yearly', label: '每年农历' }
]

const form = ref({
  id: null,
  title: '',
  date: today,
  repeat: 'none',
  category: 'life',
  countMode: 'both',
  adjustToWorkday: false,
  pinned: false,
  note: '',
  calendarType: 'solar', // solar | lunar
  lunarMonth: null,
  lunarDay: null,
  lunarLeap: false,
  until: ''
})

const errors = ref({})
const saving = ref(false)
const deleting = ref(false)

const countModeHint = computed(() => {
  switch (form.value.countMode) {
    case 'natural':
      return '按日历天数计算，今天为 0，目标日当天为 0'
    case 'workday':
      return '只数工作日：周一至周五，扣除法定节假日，加上调休补班的周末'
    default:
      return '同时显示自然天数与工作日天数，卡片主数字按设置优先'
  }
})

const repeatOptions = computed(() => (form.value.calendarType === 'lunar' ? LUNAR_REPEATS : SOLAR_REPEATS))

const lunarMonths = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'][i] + '月'
}))
const lunarDays = Array.from({ length: 30 }, (_, i) => ({
  value: i + 1,
  label: [
    '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ][i]
}))

/** 农历预览：闰月标记 + 换算后的公历日期 */
const lunarInfo = computed(() => {
  const m = Number(form.value.lunarMonth)
  const d = Number(form.value.lunarDay)
  if (!m || !d) return null
  const month = form.value.lunarLeap ? -m : m
  const label = lunarDateLabel(m, d, form.value.lunarLeap)
  // “仅一次”看从今天起最近一次；重复则展示下次发生日
  const next = lunarToNextSolar(month, d, today)
  return { month, day: d, label, next }
})

/** 公历模式下的农历副标题 */
const solarLunarText = computed(() => {
  if (!isValidDateKey(form.value.date)) return ''
  const l = solarToLunar(form.value.date)
  return `农历 ${l.text}${l.festival ? ' · ' + l.festival : ''}`
})

const lunarHint = computed(() => {
  if (!lunarInfo.value) return '选择农历月日，自动换算为公历日期'
  const { next, label } = lunarInfo.value
  if (!next) return `${label}：该农历日期无法换算`
  const repeatText = form.value.repeat === 'lunar-yearly' ? '每年农历重复' : '仅此一次'
  return `${label} → 公历 ${formatCN(next)}（${`周${WEEKDAY_NAMES[weekday(next)]}`}）· ${repeatText}`
})

// 切换日历类型时，修正不兼容的重复方式
watch(
  () => form.value.calendarType,
  (t) => {
    if (t === 'lunar' && form.value.repeat !== 'none' && form.value.repeat !== 'lunar-yearly') {
      form.value.repeat = 'lunar-yearly'
    }
    if (t === 'solar' && form.value.repeat === 'lunar-yearly') {
      // 公历里保留“每年农历”也合法，不强制改
    }
  }
)

/* ---------- 弹层打开时锁定背景滚动 ---------- */
let scrollLockCleanup = null
function lockBackgroundScroll() {
  const doc = document.documentElement
  const prevHtmlOverflow = doc.style.overflow
  const prevBodyOverflow = document.body.style.overflow
  const prevScrollY = window.scrollY
  doc.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'
  document.body.classList.add('sheet-open')
  scrollLockCleanup = () => {
    doc.style.overflow = prevHtmlOverflow
    document.body.style.overflow = prevBodyOverflow
    document.body.classList.remove('sheet-open')
    window.scrollTo(0, prevScrollY)
  }
}

onMounted(async () => {
  lockBackgroundScroll()
  if (!isNew.value) {
    const e = props.event
    Object.assign(form.value, {
      id: e.id,
      title: e.title || '',
      date: e.date || today,
      repeat: e.repeat || 'none',
      category: e.category || 'life',
      countMode: e.countMode || 'both',
      adjustToWorkday: Boolean(e.adjustToWorkday),
      pinned: Boolean(e.pinned),
      note: e.note || '',
      calendarType: e.lunarMonth && e.lunarDay ? 'lunar' : 'solar',
      lunarMonth: Math.abs(e.lunarMonth) || null,
      lunarDay: e.lunarDay || null,
      lunarLeap: Number(e.lunarMonth) < 0,
      until: e.until || ''
    })
  } else if (store.categories.length && !store.categories.find((c) => c.key === form.value.category)) {
    form.value.category = store.categories[0].key
  }
  await nextTick()
  // 已归档的事件不自动弹键盘，方便先看清状态
  if (!isArchived.value) document.querySelector('.sheet input[type="text"]')?.focus?.()
})

onBeforeUnmount(() => {
  scrollLockCleanup?.()
  scrollLockCleanup = null
})

function validate() {
  const e = {}
  if (!form.value.title.trim()) e.title = '请填写标题'
  if (form.value.calendarType === 'solar' && !isValidDateKey(form.value.date)) e.date = '请选择有效日期'
  if (form.value.calendarType === 'lunar') {
    if (!form.value.lunarMonth) e.lunar = '请选择农历月份'
    else if (!form.value.lunarDay) e.lunar = '请选择农历日期'
    else if (!lunarInfo.value?.next) e.lunar = '该农历日期不存在，请检查闰月设置'
  }
  errors.value = e
  return Object.keys(e).length === 0
}

function buildPayload() {
  let date = form.value.date
  let lunarMonth = null
  let lunarDay = null
  if (form.value.calendarType === 'lunar') {
    lunarMonth = lunarInfo.value.month
    lunarDay = lunarInfo.value.day
    // 编辑时以原日期为起点，避免保存后目标日被往前挪
    const from = isNew.value ? today : props.event?.date || today
    const next = lunarToNextSolar(lunarMonth, lunarDay, from)
    if (!next) throw new Error('无法换算该农历日期')
    date = next
  }
  return {
    title: form.value.title.trim(),
    date,
    repeat: form.value.repeat,
    category: form.value.category,
    countMode: form.value.countMode,
    adjustToWorkday: form.value.adjustToWorkday,
    pinned: form.value.pinned,
    note: form.value.note.trim(),
    lunarMonth,
    lunarDay,
    until: form.value.until || null,
    updatedAt: Date.now()
  }
}

async function save() {
  if (!validate()) return
  saving.value = true
  try {
    const payload = buildPayload()
    if (isNew.value) {
      await db.events.add({ ...payload, archived: false, sort: 0, createdAt: Date.now() })
    } else {
      await db.events.update(form.value.id, payload)
    }
    await reloadEvents()
    showToast(isNew.value ? '已添加' : '已保存')
    emit('close')
  } catch (err) {
    console.error(err)
    showToast('保存失败：' + (err?.message || err))
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!deleting.value) {
    deleting.value = true
    showToast('再点一次确认删除')
    setTimeout(() => (deleting.value = false), 2500)
    return
  }
  await db.events.delete(form.value.id)
  await reloadEvents()
  showToast('已删除')
  emit('close')
}

async function archive() {
  await db.events.update(form.value.id, { archived: true, updatedAt: Date.now() })
  await reloadEvents()
  showToast('已归档，可在首页「归档」中查看')
  emit('close')
}

async function unarchive() {
  await db.events.update(form.value.id, { archived: false, updatedAt: Date.now() })
  await reloadEvents()
  showToast('已恢复到倒数列表')
  emit('close')
}
</script>

<template>
  <div class="sheet-backdrop" @click.self="emit('close')">
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-header">
        <div class="sheet-title">
          <h2>{{ isNew ? '新建倒数日' : '编辑倒数日' }}</h2>
          <span v-if="isArchived" class="archived-badge"><Icon name="archive" :size="12" />已归档</span>
        </div>
        <button class="icon-btn ghost" aria-label="关闭" @click="emit('close')"><Icon name="close" :size="20" /></button>
      </div>

      <div class="sheet-body">
        <label class="field">
          <span class="label">标题</span>
          <input v-model="form.title" type="text" placeholder="比如：项目验收、妈妈生日" maxlength="40" />
          <span v-if="errors.title" class="error">{{ errors.title }}</span>
        </label>

        <div class="field">
          <span class="label">日历类型</span>
          <div class="segment two">
            <button :class="{ active: form.calendarType === 'solar' }" @click="form.calendarType = 'solar'">公历</button>
            <button :class="{ active: form.calendarType === 'lunar' }" @click="form.calendarType = 'lunar'">农历</button>
          </div>
        </div>

        <label v-if="form.calendarType === 'solar'" class="field">
          <span class="label">日期</span>
          <input v-model="form.date" type="date" />
          <span class="hint">{{ isValidDateKey(form.date) ? formatCN(form.date) + ' · ' + solarLunarText : '' }}</span>
          <span v-if="errors.date" class="error">{{ errors.date }}</span>
        </label>

        <div v-else class="field">
          <span class="label">农历日期</span>
          <div class="lunar-picker">
            <select v-model="form.lunarMonth" aria-label="农历月份">
              <option :value="null" disabled>月</option>
              <option v-for="m in lunarMonths" :key="m.value" :value="m.value">{{ m.label }}</option>
            </select>
            <select v-model="form.lunarDay" aria-label="农历日">
              <option :value="null" disabled>日</option>
              <option v-for="d in lunarDays" :key="d.value" :value="d.value">{{ d.label }}</option>
            </select>
            <button
              class="leap-btn"
              :class="{ on: form.lunarLeap }"
              role="switch"
              :aria-checked="form.lunarLeap"
              title="闰月"
              @click="form.lunarLeap = !form.lunarLeap"
            >{{ form.lunarLeap ? '闰月 ✓' : '闰月' }}</button>
          </div>
          <span class="hint" :class="{ bad: errors.lunar }">{{ lunarHint }}</span>
          <span v-if="errors.lunar" class="error">{{ errors.lunar }}</span>
        </div>

        <div class="field">
          <span class="label">重复</span>
          <div class="rail wrap">
            <button
              v-for="r in repeatOptions"
              :key="r.value"
              class="pill"
              :class="{ active: form.repeat === r.value }"
              @click="form.repeat = r.value"
            >{{ r.label }}</button>
          </div>
          <span v-if="form.calendarType === 'lunar'" class="hint">每年同一农历月日，如生日、忌日</span>
        </div>

        <div class="field">
          <span class="label">分类</span>
          <div class="rail wrap">
            <button
              v-for="c in store.categories"
              :key="c.key"
              class="pill"
              :class="{ active: form.category === c.key }"
              @click="form.category = c.key"
            >
              <span class="cat-dot" :style="{ background: c.color }"></span>{{ c.name }}
            </button>
          </div>
        </div>

        <div class="field">
          <span class="label">计数方式</span>
          <div class="segment three">
            <button :class="{ active: form.countMode === 'natural' }" @click="form.countMode = 'natural'">自然日</button>
            <button :class="{ active: form.countMode === 'workday' }" @click="form.countMode = 'workday'">工作日</button>
            <button :class="{ active: form.countMode === 'both' }" @click="form.countMode = 'both'">两者</button>
          </div>
          <span class="hint">{{ countModeHint }}</span>
        </div>

        <div class="field">
          <label class="switch-row">
            <span class="switch-text">
              <span class="label">目标日不是工作日时顺延</span>
              <span class="hint">顺延到下一个工作日再倒数</span>
            </span>
            <button class="switch" :class="{ on: form.adjustToWorkday }" role="switch" :aria-checked="form.adjustToWorkday" @click="form.adjustToWorkday = !form.adjustToWorkday"></button>
          </label>
          <label class="switch-row">
            <span class="switch-text">
              <span class="label">置顶显示</span>
              <span class="hint">固定在列表最前面</span>
            </span>
            <button class="switch" :class="{ on: form.pinned }" role="switch" :aria-checked="form.pinned" @click="form.pinned = !form.pinned"></button>
          </label>
        </div>

        <label v-if="form.repeat !== 'none'" class="field">
          <span class="label">重复截止（可选）</span>
          <input v-model="form.until" type="date" />
          <span class="hint">留空表示一直重复</span>
        </label>

        <label class="field">
          <span class="label">备注</span>
          <textarea v-model="form.note" placeholder="可选，最多 200 字" maxlength="200" rows="2"></textarea>
        </label>
      </div>

      <div class="sheet-footer">
        <div v-if="!isNew" class="footer-danger">
          <button v-if="isArchived" class="btn sm ghost" @click="unarchive"><Icon name="restore" :size="15" />取消归档</button>
          <button v-else class="btn sm ghost" @click="archive"><Icon name="archive" :size="15" />归档</button>
          <button class="btn sm ghost danger-text" @click="remove"><Icon name="trash" :size="15" />{{ deleting ? '确认删除' : '删除' }}</button>
        </div>
        <div class="footer-main">
          <button class="btn secondary" @click="emit('close')">取消</button>
          <button class="btn primary" :disabled="saving" @click="save">{{ isNew ? '添加' : '保存' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sheet-backdrop {
  z-index: 100;
  touch-action: none;
  overscroll-behavior: contain;
}
.sheet { max-height: 94dvh; }
.sheet-title { display: flex; align-items: center; gap: 8px; }
.archived-badge {
  display: inline-flex; align-items: center; gap: 4px;
  height: 22px; padding: 0 8px; border-radius: 999px;
  background: var(--bg-sunken); color: var(--text-secondary);
  font-size: 11px; font-weight: 500;
}
.field { display: flex; flex-direction: column; gap: 7px; }
.label { font-size: 13px; font-weight: 500; color: var(--text-secondary); }
.hint { font-size: 12px; color: var(--text-tertiary); line-height: 1.45; }
.hint.bad { color: var(--holiday); }
/* 备注多行框：明确从左上角开始排版，避免 iOS Safari 把 placeholder 渲染到垂直居中 */
.sheet textarea {
  display: block; resize: vertical; min-height: 64px; max-height: 200px;
  text-align: left; vertical-align: top;
  padding: 12px 12px; line-height: 1.5;
}
.sheet textarea::placeholder { text-align: left; }
.error { font-size: 12px; color: var(--holiday); }
.lunar-picker { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; }
.leap-btn {
  height: 44px; padding: 0 12px; border-radius: var(--radius-sm);
  background: var(--bg-sunken); border: 1px solid var(--border);
  color: var(--text-secondary); font-size: 13px; font-weight: 500; white-space: nowrap;
  transition: all 0.15s;
}
.leap-btn.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-deep); }
/* global .rail 带 margin:0 -20px 用于首页贴边滚动；弹层内 wrap 轨道必须归零，否则首个 pill 贴屏幕边 */
.rail.wrap { flex-wrap: wrap; overflow: visible; padding: 0; margin: 0; row-gap: 8px; }
.segment.two { grid-template-columns: 1fr 1fr; }
.segment.three { grid-template-columns: 1fr 1fr 1fr; }
.cat-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }

/* 开关行：文字与开关左右分布，说明文字在标题下方，不再重叠 */
.switch-row {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; padding: 8px 0; cursor: pointer;
}
.switch-row + .switch-row { border-top: 1px solid var(--border); }
.switch-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.switch-text .label { color: var(--text); }
.switch-text .hint { white-space: normal; }

/* 底部按钮：危险操作单独一行，主操作一行，绝不换行挤压 */
.sheet-footer { flex-direction: column; gap: 8px; }
.footer-danger {
  display: flex; justify-content: flex-start; gap: 8px;
  padding-bottom: 8px; border-bottom: 1px solid var(--border);
}
.footer-danger .btn { color: var(--text-secondary); }
.footer-danger .btn.danger-text { color: var(--holiday); }
.footer-main { display: flex; gap: 10px; }
.footer-main .btn { flex: 1; }
</style>
