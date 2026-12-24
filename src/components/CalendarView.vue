<script setup>
import { ref, computed, watch } from 'vue'
import { store, calendar, showToast, computedEvents, saveDayNote } from '../store.js'
import { resolveEventColor, resolveEventIcon } from '../data/eventIcons.js'

const emit = defineEmits(['openEvent'])
import { todayKey, monthMatrix, formatCNYearMonth, addDays, parseDateKey } from '../lib/date.js'
import { setOverride } from '../db/index.js'
import { FALLBACK_YEARS_WARNING } from '../lib/workday.js'
import { solarToLunar, solarFestival } from '../lib/lunar.js'
import Icon from './Icon.vue'

const current = ref(todayKey())
const selected = ref(null)
const pickerOpen = ref(false)
const pickerYear = ref(Number(todayKey().slice(0, 4)))
const today = computed(() => store.today)
const hasData = computed(() => calendar.value.hasYear(current.value.slice(0, 4)))

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日']
const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
const matrix = computed(() => monthMatrix(current.value, 1))

const stats = computed(() => calendar.value.monthStats(current.value))

function goMonth(delta) {
  const d = parseDateKey(current.value)
  const t = new Date(d.getFullYear(), d.getMonth() + delta, 1)
  current.value = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-01`
}
function goToday() {
  current.value = todayKey()
}
/** 点击标题：打开年月选择面板（年份先对齐当前显示的月份） */
function togglePicker() {
  if (pickerOpen.value) {
    pickerOpen.value = false
    return
  }
  pickerYear.value = Number(current.value.slice(0, 4))
  pickerOpen.value = true
}
function pickerYearShift(delta) {
  pickerYear.value += delta
}
function pickMonth(m) {
  current.value = `${pickerYear.value}-${String(m).padStart(2, '0')}-01`
  pickerOpen.value = false
}
function isPicked(m) {
  return Number(current.value.slice(0, 4)) === pickerYear.value && Number(current.value.slice(5, 7)) === m
}
function isPickerToday(m) {
  return Number(today.value.slice(0, 4)) === pickerYear.value && Number(today.value.slice(5, 7)) === m
}
function isCurrentMonth(key) {
  return key.slice(0, 7) === current.value.slice(0, 7)
}
/** 当月每个日期对应的事件（含农历 / 重复事件换算后的目标日） */
const eventsByDay = computed(() => {
  const map = {}
  for (const x of computedEvents.value) {
    const t = x.info.target
    if (!map[t]) map[t] = []
    map[t].push(x)
    if (x.info.adjustedTarget && x.info.adjustedTarget !== t) {
      if (!map[x.info.adjustedTarget]) map[x.info.adjustedTarget] = []
      map[x.info.adjustedTarget].push(x)
    }
  }
  return map
})

/** 一次性算好整月 42 格，避免模板里每格重复计算 3 次 */
const cellMap = computed(() => {
  const map = {}
  for (const key of matrix.value) map[key] = dayInfo(key)
  return map
})

function dayInfo(key) {
  const t = calendar.value.dayType(key)
  const lunar = solarToLunar(key)
  const fest = solarFestival(key) || lunar.festival
  return {
    ...t,
    lunarText: lunar.day === '初一' ? (lunar.leap ? '闰' : '') + lunar.month + '月' : lunar.day,
    festival: fest,
    isToday: key === today.value,
    inMonth: isCurrentMonth(key),
    isSelected: key === selected.value,
    events: eventsByDay.value[key] || [],
    note: store.dayNotes[key] || ''
  }
}

async function mark(type) {
  const k = selected.value
  if (!k) return
  const cur = store.overrides[k]
  // 再次点击同一类型 = 清除覆盖
  const next = cur === type ? null : type
  await setOverride(k, next)
  store.overrides = { ...store.overrides, [k]: next }
  if (next === null) delete store.overrides[k]
  showToast(next === 'work' ? '已标记为上班' : next === 'off' ? '已标记为休息' : '已恢复默认')
}

function clearOverride() {
  mark(store.overrides[selected.value] || 'off')
}

/* ---------- 按日备注 ---------- */
const noteDraft = ref('')
let noteTimer = null
const selectedInfo = computed(() => (selected.value ? dayInfo(selected.value) : null))

/** 切换选中日期时同步草稿；正在输入时不清空 */
watch(selected, (k) => {
  clearTimeout(noteTimer)
  noteDraft.value = k ? store.dayNotes[k] || '' : ''
})

function onNoteInput() {
  clearTimeout(noteTimer)
  const k = selected.value
  if (!k) return
  noteTimer = setTimeout(async () => {
    await saveDayNote(k, noteDraft.value)
  }, 500)
}

async function flushNote() {
  clearTimeout(noteTimer)
  const k = selected.value
  if (!k) return
  const cur = store.dayNotes[k] || ''
  if (noteDraft.value.trim() !== cur) await saveDayNote(k, noteDraft.value)
}
</script>

<template>
  <div class="cal">
    <div class="cal-head card">
      <button class="icon-btn ghost" aria-label="上个月" @click="goMonth(-1)"><Icon name="chevron-left" :size="22" /></button>
      <button class="cal-title" :class="{ open: pickerOpen }" aria-label="选择年月" :aria-expanded="pickerOpen" @click="togglePicker">
        <h2>{{ formatCNYearMonth(current) }}<Icon name="chevron-down" :size="16" /></h2>
        <span class="tiny muted">{{ hasData ? '已收录法定节假日' : '节假日数据待更新' }}</span>
      </button>
      <button class="icon-btn ghost" aria-label="下个月" @click="goMonth(1)"><Icon name="chevron-right" :size="22" /></button>
    </div>

    <div v-if="pickerOpen" class="ym-picker card">
      <div class="ym-head">
        <button class="icon-btn ghost" aria-label="上一年" @click="pickerYearShift(-1)"><Icon name="chevron-left" :size="20" /></button>
        <span class="ym-year tnum">{{ pickerYear }}年</span>
        <button class="icon-btn ghost" aria-label="下一年" @click="pickerYearShift(1)"><Icon name="chevron-right" :size="20" /></button>
      </div>
      <div class="ym-grid">
        <button
          v-for="(m, i) in MONTHS"
          :key="m"
          class="ym-month"
          :class="{ active: isPicked(i + 1), today: isPickerToday(i + 1) }"
          @click="pickMonth(i + 1)"
        >{{ m }}</button>
      </div>
    </div>

    <div class="stats">
      <div class="stat"><span class="stat-num">{{ stats.workdays }}</span><span class="stat-label">工作日</span></div>
      <div class="stat"><span class="stat-num">{{ stats.holidays }}</span><span class="stat-label">休息日</span></div>
      <div class="stat"><span class="stat-num">{{ stats.makeups }}</span><span class="stat-label">补班</span></div>
      <button class="today-btn" @click="goToday">回今天</button>
    </div>

    <div v-if="!hasData" class="notice warn">
      <Icon name="info" :size="16" />
      <span>{{ FALLBACK_YEARS_WARNING }}</span>
    </div>

    <div class="calendar card">
      <div class="week-row">
        <span v-for="w in WEEK_LABELS" :key="w" class="week-label" :class="{ weekend: w === '六' || w === '日' }">{{ w }}</span>
      </div>
      <div class="grid">
        <button
          v-for="key in matrix"
          :key="key"
          class="day"
          :class="[
            `type-${cellMap[key].type}`,
            { dim: !cellMap[key].inMonth, today: cellMap[key].isToday, selected: cellMap[key].isSelected }
          ]"
          :aria-label="`${key} ${cellMap[key].festival || cellMap[key].lunarText}`"
          @click="selected = key"
        >
          <span class="day-num">{{ Number(key.slice(8)) }}</span>
          <span v-if="cellMap[key].events.length" class="day-evt" :style="{ '--ec': resolveEventColor(cellMap[key].events[0].event, null) }">
            {{ cellMap[key].events[0].event.title }}
          </span>
          <span v-else class="day-sub">{{ cellMap[key].festival || cellMap[key].lunarText }}</span>
          <i v-if="cellMap[key].note" class="day-note-dot" aria-label="有备注"></i>
        </button>
      </div>
    </div>

    <div class="legend card">
      <span class="lg"><i class="sw holiday"></i>法定假日</span>
      <span class="lg"><i class="sw weekend"></i>周末</span>
      <span class="lg"><i class="sw makeup"></i>调休补班</span>
      <span class="lg"><i class="sw workday"></i>工作日</span>
      <span class="lg"><i class="sw evt"></i>倒数日</span>
      <span class="lg"><i class="sw note"></i>备注</span>
    </div>

    <div v-if="selected" class="day-detail card">
      <div class="dd-head">
        <div>
          <h3>{{ selected }}</h3>
          <p class="tiny muted">
            周{{ '日一二三四五六'[parseDateKey(selected).getDay()] }} ·
            {{ dayInfo(selected).name || (calendar.isWorkday(selected) ? '工作日' : '休息日') }}
            <template v-if="dayInfo(selected).source === 'override'">（手动）</template>
          </p>
        </div>
        <button class="icon-btn ghost" @click="selected = null"><Icon name="close" :size="18" /></button>
      </div>
      <div v-if="selectedInfo?.events.length" class="dd-events">
        <button
          v-for="x in selectedInfo.events"
          :key="x.event.id"
          class="dd-evt"
          :style="{ '--ec': resolveEventColor(x.event, null) }"
          @click="emit('openEvent', x.event)"
        >
          <span class="dd-evt-icon"><Icon :name="resolveEventIcon(x.event, null)" :size="14" /></span>
          <span class="dd-evt-title">{{ x.event.title }}</span>
          <span class="dd-evt-num">{{ x.info.natural >= 0 ? `${x.info.natural} 天` : `已过 ${-x.info.natural} 天` }}</span>
        </button>
      </div>

      <div class="dd-actions">
        <button class="btn sm secondary" :class="{ primary: store.overrides[selected] === 'work' }" @click="mark('work')">
          <Icon name="briefcase" :size="15" />{{ store.overrides[selected] === 'work' ? '已设为上班' : '设为上班' }}
        </button>
        <button class="btn sm secondary" :class="{ primary: store.overrides[selected] === 'off' }" @click="mark('off')">
          <Icon name="coffee" :size="15" />{{ store.overrides[selected] === 'off' ? '已设为休息' : '设为休息' }}
        </button>
        <button v-if="store.overrides[selected]" class="btn sm ghost" @click="clearOverride">清除</button>
      </div>

      <label class="dd-note">
        <span class="dd-note-label"><Icon name="edit" :size="14" />备注</span>
        <input
          v-model="noteDraft"
          type="text"
          maxlength="60"
          placeholder="给这一天写点什么，如：年会、体检、交房租"
          @input="onNoteInput"
          @blur="flushNote"
        />
      </label>
    </div>

    <p class="tiny muted foot-note">
      数据来源：国务院办公厅节假日安排（holiday-cn 自动抓取）。
      点击任意日期可手动标记上班/休息，优先级高于法定数据。
    </p>
  </div>
</template>

<style scoped>
.cal { display: flex; flex-direction: column; gap: 12px; }
.cal-head { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; }
.cal-title {
  flex: 1; text-align: center; min-width: 0;
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: 2px 4px; border-radius: var(--radius-sm);
  transition: background 0.15s;
}
.cal-title:active, .cal-title.open { background: var(--bg-sunken); }
.cal-title h2 { margin: 0; font-size: 17px; display: inline-flex; align-items: center; gap: 4px; }
.cal-title h2 .icon { color: var(--text-tertiary); transition: transform 0.2s; }
.cal-title.open h2 .icon { transform: rotate(180deg); }

/* 年月选择面板 */
.ym-picker { padding: 8px 10px 10px; animation: popIn 0.18s ease; }
.ym-head { display: flex; align-items: center; justify-content: space-between; padding: 0 4px 4px; }
.ym-head .icon-btn { width: 34px; height: 34px; }
.ym-year { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; }
.ym-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.ym-month {
  height: 40px; border-radius: var(--radius-sm);
  background: var(--bg-sunken); color: var(--text);
  font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums;
  transition: all 0.12s;
}
.ym-month:active { transform: scale(0.96); }
.ym-month.today { box-shadow: inset 0 0 0 1px var(--accent); color: var(--accent); }
.ym-month.active { background: var(--text); color: var(--bg); box-shadow: none; }
.stats { display: flex; gap: 8px; align-items: stretch; }
.stat {
  flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px;
  background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-sm);
  padding: 10px 6px;
}
.stat-num { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
.stat:nth-child(1) .stat-num { color: var(--work); }
.stat:nth-child(2) .stat-num { color: var(--rest); }
.stat:nth-child(3) .stat-num { color: var(--accent); }
.stat-label { font-size: 11px; color: var(--text-tertiary); }
.today-btn {
  flex: none; padding: 0 14px; border-radius: var(--radius-sm);
  background: var(--bg-elevated); border: 1px solid var(--border); color: var(--text-secondary); font-size: 13px; font-weight: 500;
}
.notice { display: flex; gap: 8px; align-items: flex-start; padding: 10px 12px; border-radius: var(--radius-sm); font-size: 12px; line-height: 1.5; }
.notice.warn { background: var(--warning-soft); color: var(--warning); border: 1px solid color-mix(in srgb, var(--warning) 25%, transparent); }
.calendar { padding: 10px 8px 12px; }
.week-row { display: grid; grid-template-columns: repeat(7, 1fr); margin-bottom: 4px; }
.week-label { text-align: center; font-size: 11px; color: var(--text-tertiary); font-weight: 500; }
.week-label.weekend { color: var(--rest); }
/* 关键：1fr 的下限是 min-content，长节日名会把列撑爆导致整月错位；
   改用 minmax(0, 1fr) 强制等宽，并把每格尺寸锁死。 */
.grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 2px 0;
}
.day {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
  border-radius: 10px; position: relative; transition: background 0.12s;
  width: 100%; min-width: 0; min-height: 46px; aspect-ratio: 1 / 1.05;
  padding: 0; overflow: hidden;
}
.day:active { background: var(--bg-sunken); }
.day-num { font-size: 15px; font-weight: 500; font-variant-numeric: tabular-nums; line-height: 1.1; white-space: nowrap; flex: none; }
.day-sub {
  font-size: 9px; color: var(--text-tertiary); line-height: 1;
  max-width: 100%; flex: none;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.day.dim { opacity: 0.32; }
/* 有倒数日的格子：用事件色的小字替代农历，更醒目 */
.day-evt {
  font-size: 9px; font-weight: 600; color: var(--ec);
  max-width: 100%; flex: none;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  line-height: 1;
}
.day-note-dot {
  position: absolute; left: 50%; bottom: 3px; transform: translateX(-50%);
  width: 4px; height: 4px; border-radius: 50%; background: var(--accent);
}
.day.selected .day-note-dot { background: var(--accent-deep); }
.day.today .day-num { color: var(--accent); font-weight: 700; }
.day.today::after { content: ''; position: absolute; top: 4px; width: 4px; height: 4px; border-radius: 50%; background: var(--accent); }
.day.selected { box-shadow: inset 0 0 0 2px var(--accent); background: var(--accent-soft); }
.day.type-holiday .day-num { color: var(--holiday); }
.day.type-holiday { background: color-mix(in srgb, var(--holiday-soft) 55%, transparent); }
.day.type-weekend .day-num { color: var(--rest); }
.day.type-weekend { background: color-mix(in srgb, var(--rest-soft) 55%, transparent); }
.day.type-makeup .day-num { color: var(--work); font-weight: 700; }
.day.type-makeup { background: var(--work-soft); }
.day.type-makeup::before {
  content: '班'; position: absolute; top: 2px; right: 3px; font-size: 8px; color: var(--work); font-weight: 700;
}
.day.type-holiday::before {
  content: '休'; position: absolute; top: 2px; right: 3px; font-size: 8px; color: var(--holiday); font-weight: 700;
}
.legend { display: flex; gap: 14px; flex-wrap: wrap; padding: 10px 14px; }
.lg { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-secondary); }
.sw { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.sw.holiday { background: var(--holiday-soft); border: 1px solid var(--holiday); }
.sw.weekend { background: var(--rest-soft); border: 1px solid var(--rest); }
.sw.makeup { background: var(--work-soft); border: 1px solid var(--work); }
.sw.workday { background: var(--bg-elevated); border: 1px solid var(--border); }
.sw.evt { background: var(--accent-soft); border: 1px solid var(--accent); }
.sw.note { background: var(--bg-elevated); border: 1px solid var(--border); position: relative; }
.sw.note::after { content: ''; position: absolute; left: 50%; bottom: 1px; transform: translateX(-50%); width: 3px; height: 3px; border-radius: 50%; background: var(--accent); }
.day-detail { padding: 14px 16px; animation: popIn 0.2s ease; }
.dd-head { display: flex; justify-content: space-between; align-items: flex-start; }
.dd-head h3 { margin: 0; font-size: 16px; font-variant-numeric: tabular-nums; }
.dd-head p { margin: 4px 0 0; }
.dd-actions { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
/* 当天关联的倒数日 */
.dd-events { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
.dd-evt {
  display: flex; align-items: center; gap: 8px; width: 100%;
  padding: 7px 10px; border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--ec) 10%, var(--bg-elevated));
  text-align: left;
}
.dd-evt:active { background: color-mix(in srgb, var(--ec) 18%, var(--bg-elevated)); }
.dd-evt-icon {
  width: 24px; height: 24px; border-radius: 50%; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ec); color: #fff;
}
.dd-evt-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dd-evt-num { font-size: 12px; color: var(--ec); font-variant-numeric: tabular-nums; font-weight: 500; }
/* 按日备注 */
.dd-note {
  display: flex; flex-direction: column; gap: 6px; margin-top: 12px;
}
.dd-note-label { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--text-tertiary); }
.dd-note input { font-size: 14px; padding: 9px 12px; }
.dd-actions .btn.primary { background: var(--accent); color: #fff; }
.foot-note { text-align: center; padding: 0 12px; line-height: 1.6; }
</style>
