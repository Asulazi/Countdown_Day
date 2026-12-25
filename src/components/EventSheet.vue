<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { store, reloadEvents, showToast, categoryOf as _catOf } from '../store.js'
import { db } from '../db/index.js'
import { todayKey, isValidDateKey, formatCN, weekday, WEEKDAY_NAMES } from '../lib/date.js'
import { solarToLunar, lunarToNextSolar, lunarDateLabel } from '../lib/lunar.js'
import Icon from './Icon.vue'
import { lockBodyScroll } from '../lib/scrollLock.js'
import LunarWheelPicker from './LunarWheelPicker.vue'
import SolarWheelPicker from './SolarWheelPicker.vue'
import IconPicker from './IconPicker.vue'
import { useConfirm } from '../lib/confirm.js'
import { EVENT_ICON_GROUPS } from '../data/eventIcons.js'

const props = defineProps({ event: { type: [Object, String], default: null } })
const emit = defineEmits(['close'])

const isNew = computed(() => props.event === 'new' || !props.event)
const isArchived = computed(() => Boolean(props.event && props.event !== 'new' && props.event.archived))
const isHidden = computed(() => Boolean(props.event && props.event !== 'new' && props.event.hidden))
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
  until: '',
  color: '',
  icon: '',
  iconStyle: 'line'
})

const errors = ref({})
const saving = ref(false)
const { ask: confirmAsk } = useConfirm()

/** 打开时的表单快照，用于判断「有没有改动」 */
let snapshot = ''
function formSnapshot() {
  return JSON.stringify({
    title: form.value.title, date: form.value.date, repeat: form.value.repeat,
    category: form.value.category, countMode: form.value.countMode,
    adjustToWorkday: form.value.adjustToWorkday, pinned: form.value.pinned,
    note: form.value.note, calendarType: form.value.calendarType,
    lunarMonth: form.value.lunarMonth, lunarDay: form.value.lunarDay,
    lunarLeap: form.value.lunarLeap, until: form.value.until,
    color: form.value.color, icon: form.value.icon, iconStyle: form.value.iconStyle
  })
}
const isDirty = computed(() => formSnapshot() !== snapshot)

/* 图标 / 颜色选择页（全屏，实时预览） */
const iconPickerOpen = ref(false)
const currentCategory = computed(() => _catOf({ category: form.value.category }))
const previewColor = computed(() => form.value.color || currentCategory.value.color)
const previewIcon = computed(() => form.value.icon || currentCategory.value.icon)
const iconCount = EVENT_ICON_GROUPS.reduce((a, g) => a + g.icons.length, 0)
function openIconPicker() {
  iconPickerOpen.value = true
}
function onIconUpdate(v) {
  form.value.color = v.color
  form.value.icon = v.icon
  form.value.iconStyle = normalizeIconStyle(v.iconStyle)
}
function normalizeIconStyle(v) {
  return v === '3d' || v === 'color' ? v : 'line'
}

/* 农历滚轮选择器：draft 为滚轮过程中的临时值，点「完成」才写回表单 */
const lunarWheelOpen = ref(false)
const lunarDraft = ref({ month: null, day: null, leap: false })
function openLunarWheel() {
  lunarDraft.value = {
    month: form.value.lunarMonth || 5,
    day: form.value.lunarDay || 15,
    leap: Boolean(form.value.lunarLeap)
  }
  errors.value = { ...errors.value, lunar: '' }
  lunarWheelOpen.value = true
}
function closeLunarWheel() {
  lunarWheelOpen.value = false
}
function onLunarDraftUpdate(v) {
  lunarDraft.value = { ...lunarDraft.value, ...v }
}
function onLunarConfirm() {
  form.value.lunarMonth = Number(lunarDraft.value.month)
  form.value.lunarDay = Number(lunarDraft.value.day)
  form.value.lunarLeap = Boolean(lunarDraft.value.leap)
  if (errors.value.lunar) errors.value = { ...errors.value, lunar: '' }
  lunarWheelOpen.value = false
}

/* 公历滚轮：与农历一致，draft → 完成后写回 */
const solarWheelOpen = ref(false)
const solarDraft = ref('')
function openSolarWheel() {
  solarDraft.value = isValidDateKey(form.value.date) ? form.value.date : today
  errors.value = { ...errors.value, date: '' }
  solarWheelOpen.value = true
}
function onSolarUpdate(v) {
  solarDraft.value = v.key
}
function onSolarConfirm() {
  if (isValidDateKey(solarDraft.value)) form.value.date = solarDraft.value
  solarWheelOpen.value = false
}

/* 重复截止日期滚轮 */
const untilWheelOpen = ref(false)
const untilDraft = ref('')
function openUntilWheel() {
  untilDraft.value = isValidDateKey(form.value.until) ? form.value.until : (form.value.date || today)
  untilWheelOpen.value = true
}
function onUntilUpdate(v) {
  untilDraft.value = v.key
}
function onUntilConfirm() {
  form.value.until = isValidDateKey(untilDraft.value) ? untilDraft.value : ''
  untilWheelOpen.value = false
}
function clearUntil() {
  form.value.until = ''
}

/** 公历触发框文字：2027年3月15日 · 周一 */
const solarPickerLabel = computed(() => {
  if (!isValidDateKey(form.value.date)) return '请选择日期'
  return `${formatCN(form.value.date)} · 周${WEEKDAY_NAMES[weekday(form.value.date)]}`
})
/** 重复截止触发框文字 */
const untilPickerLabel = computed(() => {
  if (!form.value.until) return '不限（一直重复）'
  if (!isValidDateKey(form.value.until)) return '请选择日期'
  return `${formatCN(form.value.until)} · 周${WEEKDAY_NAMES[weekday(form.value.until)]}`
})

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


/** 农历预览：闰月标记 + 换算后的公历日期 */
const lunarInfo = computed(() => {
  const src = lunarWheelOpen.value ? lunarDraft.value : form.value
  const m = Number(src.month ?? src.lunarMonth)
  const d = Number(src.day ?? src.lunarDay)
  const leap = Boolean(src.leap ?? src.lunarLeap)
  if (!m || !d) return null
  const month = leap ? -m : m
  const label = lunarDateLabel(m, d, leap)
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

/** 触发框上显示的农历文字（已选：八月十五 / 未选：请选择） */
const lunarPickerLabel = computed(() => {
  const m = form.value.lunarMonth
  const d = form.value.lunarDay
  if (!m || !d) return '请选择农历日期'
  return lunarDateLabel(Number(m), Number(d), Boolean(form.value.lunarLeap))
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

/* ---------- 弹层打开时锁定背景滚动（公共实现见 lib/scrollLock.js） ---------- */
let scrollLockCleanup = null
function lockBackgroundScroll() {
  scrollLockCleanup = lockBodyScroll()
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
      until: e.until || '',
      color: e.color || '',
      icon: e.icon || '',
      iconStyle: normalizeIconStyle(e.iconStyle)
    })
  } else if (store.categories.length && !store.categories.find((c) => c.key === form.value.category)) {
    form.value.category = store.categories[0].key
  }
  snapshot = formSnapshot()
})

/** 返回：有未保存改动时二次确认 */
async function onBack() {
  if (isDirty.value && !(await confirmAsk({ title: '放弃本次修改？', message: '有尚未保存的改动，返回后将丢失。', confirmText: '放弃修改', cancelText: '继续编辑', danger: true }))) return
  emit('close')
}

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
    color: form.value.color || null,
    icon: form.value.icon || null,
    iconStyle: form.value.iconStyle === 'line' ? null : form.value.iconStyle,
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
  const title = form.value.title || '这个倒数日'
  const ok = await confirmAsk({
    title: '删除这个倒数日？',
    message: `「${title}」将被永久删除，无法恢复。`,
    confirmText: '删除', danger: true
  })
  if (!ok) return
  await db.events.delete(form.value.id)
  await reloadEvents()
  showToast('已删除')
  emit('close')
}

async function archive() {
  const ok = await confirmAsk({ title: '归档这个倒数日？', message: '归档后不再出现在首页列表，可随时在「归档」里恢复。', confirmText: '归档' })
  if (!ok) return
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

async function hideEvent() {
  const ok = await confirmAsk({ title: '隐藏这个倒数日？', message: '隐藏后不在首页显示，可在首页「隐藏」筛选里找到。', confirmText: '隐藏' })
  if (!ok) return
  await db.events.update(form.value.id, { hidden: true, updatedAt: Date.now() })
  await reloadEvents()
  showToast('已隐藏，可在首页「隐藏」中查看')
  emit('close')
}

async function unhideEvent() {
  await db.events.update(form.value.id, { hidden: false, updatedAt: Date.now() })
  await reloadEvents()
  showToast('已取消隐藏')
  emit('close')
}
</script>

<template>
  <div class="editor-page" role="dialog" aria-modal="true">
    <header class="ed-top">
      <button class="ed-back" @click="onBack"><Icon name="chevron-left" :size="22" />返回</button>
      <div class="ed-title">
        <h2>{{ isNew ? '新建倒数日' : '编辑倒数日' }}</h2>
        <span v-if="isArchived" class="archived-badge"><Icon name="archive" :size="12" />已归档</span>
      </div>
      <button class="ed-save" :disabled="saving" @click="save">{{ isNew ? '添加' : '保存' }}</button>
    </header>

    <div class="ed-body" data-scroll>
        <label class="field">
          <span class="label">标题</span>
          <input v-model="form.title" type="text" placeholder="重要日子" maxlength="40" />
          <span v-if="errors.title" class="error">{{ errors.title }}</span>
        </label>

        <div class="field">
          <span class="label">日历类型</span>
          <div class="segment two">
            <button :class="{ active: form.calendarType === 'solar' }" @click="form.calendarType = 'solar'">公历</button>
            <button :class="{ active: form.calendarType === 'lunar' }" @click="form.calendarType = 'lunar'">农历</button>
          </div>
        </div>

        <div v-if="form.calendarType === 'solar'" class="field">
          <span class="label">日期</span>
          <button type="button" class="date-like" :class="{ placeholder: !isValidDateKey(form.date) }" @click="openSolarWheel">
            <span class="date-like-text tnum">{{ solarPickerLabel }}</span>
            <Icon name="chevron-down" :size="16" />
          </button>
          <span class="hint">{{ isValidDateKey(form.date) ? solarLunarText : '' }}</span>
          <span v-if="errors.date" class="error">{{ errors.date }}</span>
        </div>

        <div v-else class="field">
          <span class="label">农历日期</span>
          <button type="button" class="date-like" :class="{ placeholder: !form.lunarMonth }" @click="openLunarWheel">
            <span class="date-like-text tnum">{{ lunarPickerLabel }}</span>
            <Icon name="chevron-down" :size="16" />
          </button>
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
          <span v-if="form.calendarType === 'lunar'" class="hint">每年同一农历月日，如生日、纪念日、重要日等</span>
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
          <span class="label">图标与颜色</span>
          <button type="button" class="appearance" @click="openIconPicker">
            <span class="appearance-icon" :style="{ background: previewColor }"><Icon :name="previewIcon" :size="20" :stroke="1.9" :variant="form.iconStyle" /></span>
            <span class="appearance-text">
              <span class="appearance-title">自定义图标</span>
              <span class="appearance-sub">从 {{ iconCount }} 个图标中选择，也可换颜色</span>
            </span>
            <Icon name="chevron-right" :size="16" />
          </button>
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

        <div v-if="form.repeat !== 'none'" class="field">
          <span class="label">重复截止（可选）</span>
          <div class="date-like-row">
            <button type="button" class="date-like" :class="{ placeholder: !form.until }" @click="openUntilWheel">
              <span class="date-like-text tnum">{{ untilPickerLabel }}</span>
              <Icon name="chevron-down" :size="16" />
            </button>
            <button v-if="form.until" type="button" class="date-clear" aria-label="清除截止日期" @click="clearUntil"><Icon name="close" :size="14" /></button>
          </div>
          <span class="hint">留空表示一直重复</span>
        </div>

        <label class="field">
          <span class="label">备注</span>
          <textarea v-model="form.note" placeholder="可选，最多 200 字" maxlength="200" rows="2"></textarea>
        </label>
      <!-- 编辑已有事件时，危险操作放在表单末尾（整页不再有底部工具栏） -->
      <div v-if="!isNew" class="ed-danger">
        <div class="ed-danger-title">更多操作</div>
        <div class="ed-danger-row">
          <button v-if="isArchived" class="btn sm secondary" @click="unarchive"><Icon name="restore" :size="15" />取消归档</button>
          <button v-else class="btn sm secondary" @click="archive"><Icon name="archive" :size="15" />归档</button>
          <button class="btn sm secondary" @click="isHidden ? unhideEvent() : hideEvent()"><Icon name="eye-off" :size="15" />{{ isHidden ? '取消隐藏' : '隐藏' }}</button>
          <button class="btn sm danger" @click="remove"><Icon name="trash" :size="15" />删除</button>
        </div>
      </div>
    </div>

    <IconPicker
      v-if="iconPickerOpen"
      :icon="previewIcon"
      :color="previewColor"
      @update="onIconUpdate"
      @close="iconPickerOpen = false"
    />

    <LunarWheelPicker
      v-if="lunarWheelOpen"
      :month="lunarDraft.month"
      :day="lunarDraft.day"
      :leap="lunarDraft.leap"
      @update="onLunarDraftUpdate"
      @confirm="onLunarConfirm"
      @cancel="closeLunarWheel"
    />

    <SolarWheelPicker
      v-if="solarWheelOpen"
      :model-value="solarDraft"
      title="公历日期"
      @update="onSolarUpdate"
      @confirm="onSolarConfirm"
      @cancel="solarWheelOpen = false"
    />

    <SolarWheelPicker
      v-if="untilWheelOpen"
      :model-value="untilDraft"
      title="重复截止日期"
      @update="onUntilUpdate"
      @confirm="onUntilConfirm"
      @cancel="untilWheelOpen = false"
    />
  </div>
</template>

<style scoped>
/* ===== 整页编辑器 ===== */
.editor-page {
  position: fixed; inset: 0; z-index: 100;
  background: var(--bg);
  display: flex; flex-direction: column;
  animation: pageIn 0.22s ease;
  overflow: hidden;
}
@keyframes pageIn { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }
.ed-top {
  position: relative;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: calc(var(--safe-top) + 12px) 16px 10px;
  flex: none;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
}
.ed-back {
  display: inline-flex; align-items: center; gap: 2px; flex: none;
  color: var(--accent); font-size: 15px; font-weight: 500; padding: 6px 4px 6px 0;
}
/* 标题绝对居中，不受左右按钮宽度不等影响；最大宽度避开两侧按钮 */
.ed-title {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  display: flex; align-items: center; gap: 8px;
  max-width: calc(100% - 150px); pointer-events: none;
}
.ed-title h2 { margin: 0; font-size: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ed-save {
  flex: none; height: 34px; padding: 0 16px; border-radius: 999px;
  background: var(--accent); color: #fff; font-size: 14px; font-weight: 600;
  transition: transform 0.1s, opacity 0.15s;
}
.ed-save:active { transform: scale(0.96); }
.ed-body {
  flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch;
  padding: 14px 20px calc(var(--safe-bottom) + 28px);
  display: flex; flex-direction: column; gap: 14px;
}
/* 底部「更多操作」：轻量分隔标题 + 一行三键等宽，不再是大卡片 */
.ed-danger {
  margin-top: 6px; padding-top: 14px;
  border-top: 1px dashed var(--border);
}
.ed-danger-title { font-size: 12px; font-weight: 600; color: var(--text-tertiary); margin-bottom: 8px; letter-spacing: 0.04em; }
.ed-danger-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ed-danger-row .btn { width: 100%; justify-content: center; padding: 0 4px; white-space: nowrap; }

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
.ed-body textarea {
  display: block; resize: vertical; min-height: 64px; max-height: 200px;
  text-align: left; vertical-align: top;
  padding: 12px 12px; line-height: 1.5;
}
.ed-body textarea::placeholder { text-align: left; }
.error { font-size: 12px; color: var(--holiday); }
/* 农历触发框：外观与 <input type="date"> 一致，点击弹底部滚轮 */
.date-like {
  display: flex; align-items: center; justify-content: space-between;
  width: 100%; min-height: 44px; padding: 0 12px;
  background: var(--bg-sunken); border: 1px solid transparent; border-radius: var(--radius-sm);
  color: var(--text); text-align: left; font-size: 15px;
  transition: border-color 0.15s, background 0.15s;
}
.date-like:active { border-color: var(--accent); background: var(--bg-elevated); }
.date-like.placeholder .date-like-text { color: var(--text-tertiary); }
.date-like .icon { color: var(--text-tertiary); }
.date-like-row { display: flex; align-items: center; gap: 8px; }
.date-like-row .date-like { flex: 1; min-width: 0; }
.date-clear {
  flex: none; width: 32px; height: 32px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  color: var(--text-tertiary); background: var(--bg-sunken);
}
.date-like-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* 图标与颜色入口 */
.appearance {
  display: flex; align-items: center; gap: 12px; width: 100%;
  min-height: 56px; padding: 8px 12px; text-align: left;
  background: var(--bg-sunken); border: 1px solid transparent; border-radius: var(--radius-sm);
  transition: border-color 0.15s, background 0.15s;
}
.appearance:active { border-color: var(--accent); background: var(--bg-elevated); }
.appearance-icon {
  width: 38px; height: 38px; border-radius: 50%; color: #fff; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
}
.appearance-text { flex: 1; display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.appearance-title { font-size: 15px; font-weight: 500; }
.appearance-sub { font-size: 12px; color: var(--text-tertiary); }
.appearance > .icon { color: var(--text-tertiary); }

/* global .rail 带 margin:0 -20px 用于首页贴边滚动；弹层内 wrap 轨道必须归零，否则首个 pill 贴屏幕边 */
.rail.wrap { flex-wrap: wrap; overflow: visible; padding: 0; margin: 0; row-gap: 8px; }
.segment.two { grid-template-columns: 1fr 1fr; }
.segment.three { grid-template-columns: 1fr 1fr 1fr; }
.cat-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }

/* 开关行：文字与开关左右分布，说明文字在标题下方，不再重叠 */
.switch-row {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; padding: 6px 0; cursor: pointer;
}
.switch-row + .switch-row { border-top: 1px solid var(--border); }
.switch-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.switch-text .label { color: var(--text); }
.switch-text .hint { white-space: normal; }

</style>
