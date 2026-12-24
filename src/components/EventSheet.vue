<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { store, reloadEvents, showToast, categoryOf } from '../store.js'
import { db } from '../db/index.js'
import { todayKey, isValidDateKey, formatCN } from '../lib/date.js'
import { solarToLunar, lunarToNextSolar } from '../lib/lunar.js'
import { REPEAT_OPTIONS } from '../lib/repeat.js'
import Icon from './Icon.vue'

const props = defineProps({ event: { type: [Object, String], default: null } })
const emit = defineEmits(['close'])

const isNew = computed(() => props.event === 'new' || !props.event)
const today = todayKey()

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
  until: ''
})

const errors = ref({})
const saving = ref(false)
const deleting = ref(false)
const lunarPreview = ref('')
const lunarDatePreview = ref('')

onMounted(async () => {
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
      lunarMonth: e.lunarMonth || null,
      lunarDay: e.lunarDay || null,
      until: e.until || ''
    })
  } else if (store.categories.length && !store.categories.find((c) => c.key === form.value.category)) {
    form.value.category = store.categories[0].key
  }
  await nextTick()
  document.querySelector('.sheet input[type="text"]')?.focus?.()
})

// 农历信息实时预览
watch(
  () => [form.value.calendarType, form.value.date, form.value.lunarMonth, form.value.lunarDay],
  () => {
    if (form.value.calendarType === 'lunar') {
      const m = Number(form.value.lunarMonth)
      const d = Number(form.value.lunarDay)
      if (m && d) {
        lunarDatePreview.value = '下次：' + (lunarToNextSolar(m, d, today) || '未找到')
        lunarPreview.value = lunarLabel(m, d)
      } else {
        lunarDatePreview.value = ''
        lunarPreview.value = ''
      }
    } else {
      lunarDatePreview.value = ''
      if (isValidDateKey(form.value.date)) {
        const l = solarToLunar(form.value.date)
        lunarPreview.value = `农历 ${l.text}${l.leap ? '（闰月）' : ''}${l.festival ? ' · ' + l.festival : ''}`
      } else lunarPreview.value = ''
    }
  },
  { immediate: true }
)

const lunarMonths = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'][i] + '月' }))
const lunarDays = Array.from({ length: 30 }, (_, i) => ({
  value: i + 1,
  label: ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'][i]
}))
const leapMonthOptions = computed(() => {
  // 简化：允许勾选"闰月"，实际是否存在由库在转换时判断
  return lunarMonths
})

function lunarLabel(m, d) {
  const lm = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'][Math.abs(m) - 1]
  const ld = lunarDays[d - 1]?.label || ''
  return `农历${m < 0 ? '闰' : ''}${lm}月${ld}`
}

const repeatLabel = computed(() => REPEAT_OPTIONS.find((r) => r.value === form.value.repeat)?.label || '不重复')

function validate() {
  const e = {}
  if (!form.value.title.trim()) e.title = '请填写标题'
  if (form.value.calendarType === 'solar' && !isValidDateKey(form.value.date)) e.date = '请选择有效日期'
  if (form.value.calendarType === 'lunar') {
    if (!form.value.lunarMonth) e.lunar = '请选择农历月份'
    if (!form.value.lunarDay) e.lunar = '请选择农历日期'
  }
  errors.value = e
  return Object.keys(e).length === 0
}

async function save() {
  if (!validate()) return
  saving.value = true
  try {
    let date = form.value.date
    let lunarMonth = null
    let lunarDay = null
    if (form.value.calendarType === 'lunar') {
      lunarMonth = Number(form.value.lunarMonth)
      lunarDay = Number(form.value.lunarDay)
      const from = isNew.value ? today : (props.event?.date || today)
      const next = lunarToNextSolar(lunarMonth, lunarDay, from)
      if (!next) {
        errors.value = { lunar: '无法换算该农历日期' }
        return
      }
      date = next
    }
    const payload = {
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
  showToast('已归档')
  emit('close')
}
</script>

<template>
  <div class="sheet-backdrop" @click.self="emit('close')">
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-header">
        <h2>{{ isNew ? '新建倒数日' : '编辑倒数日' }}</h2>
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
          <span class="hint">{{ isValidDateKey(form.date) ? formatCN(form.date) + ' · ' + lunarPreview : '' }}</span>
          <span v-if="errors.date" class="error">{{ errors.date }}</span>
        </label>

        <div v-else class="field">
          <span class="label">农历日期</span>
          <div class="two-col">
            <select v-model="form.lunarMonth">
              <option :value="null" disabled>月</option>
              <option v-for="m in lunarMonths" :key="m.value" :value="m.value">{{ m.label }}</option>
            </select>
            <select v-model="form.lunarDay">
              <option :value="null" disabled>日</option>
              <option v-for="d in lunarDays" :key="d.value" :value="d.value">{{ d.label }}</option>
            </select>
          </div>
          <span class="hint">{{ lunarDatePreview || '将按每年农历重复' }}</span>
          <span v-if="errors.lunar" class="error">{{ errors.lunar }}</span>
        </div>

        <div class="field">
          <span class="label">重复</span>
          <div class="rail wrap">
            <button
              v-for="r in REPEAT_OPTIONS.filter((o) => !(form.calendarType === 'lunar' && o.value !== 'lunar-yearly'))"
              :key="r.value"
              class="pill"
              :class="{ active: form.repeat === r.value }"
              @click="form.repeat = r.value"
            >{{ r.label }}</button>
          </div>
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
          <span class="hint">工作日 = 周一至周五，扣除法定节假日，加上调休补班的周末</span>
        </div>

        <label class="field inline">
          <span class="label">目标日不是工作日时，顺延到下一个工作日</span>
          <button class="switch" :class="{ on: form.adjustToWorkday }" role="switch" :aria-checked="form.adjustToWorkday" @click="form.adjustToWorkday = !form.adjustToWorkday"></button>
        </label>

        <label class="field inline">
          <span class="label">置顶显示</span>
          <button class="switch" :class="{ on: form.pinned }" role="switch" :aria-checked="form.pinned" @click="form.pinned = !form.pinned"></button>
        </label>

        <label v-if="form.repeat !== 'none'" class="field">
          <span class="label">重复截止（可选）</span>
          <input v-model="form.until" type="date" />
        </label>

        <label class="field">
          <span class="label">备注</span>
          <textarea v-model="form.note" placeholder="可选" maxlength="200"></textarea>
        </label>
      </div>

      <div class="sheet-footer">
        <button v-if="!isNew" class="btn danger" @click="archive"><Icon name="archive" :size="16" />归档</button>
        <button v-if="!isNew" class="btn ghost" @click="remove"><Icon name="trash" :size="16" />{{ deleting ? '确认删除' : '删除' }}</button>
        <button class="btn secondary" @click="emit('close')">取消</button>
        <button class="btn primary" :disabled="saving" @click="save">{{ isNew ? '添加' : '保存' }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sheet-backdrop { z-index: 100; }
.field { display: flex; flex-direction: column; gap: 7px; }
.field.inline { flex-direction: row; align-items: center; justify-content: space-between; gap: 16px; padding: 4px 0; }
.label { font-size: 13px; font-weight: 500; color: var(--text-secondary); }
.hint { font-size: 12px; color: var(--text-tertiary); }
.error { font-size: 12px; color: var(--holiday); }
.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.rail.wrap { flex-wrap: wrap; overflow: visible; padding: 0; }
.segment.two { grid-template-columns: 1fr 1fr; }
.segment.three { grid-template-columns: 1fr 1fr 1fr; }
.cat-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.sheet-footer .btn { flex: 1; }
.sheet-footer .btn.ghost { flex: 0 0 auto; }
</style>
