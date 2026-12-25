<script setup>
/**
 * 事件详情页（全屏）
 *
 * 首页点卡片 → 进入此页；再点「编辑」才进编辑弹层。
 * 顶部：返回 + 标题；右上角：编辑
 * 中部：大数字倒数 + 事件图标 + 颜色；日期 / 重复 / 分类 / 计数方式 / 备注
 *       Hero 支持自定义背景（预设渐变 / 相册图片），可一键生成分享图保存
 * 底部：归档 / 隐藏 / 删除 三键
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { store, computeEvent, categoryOf, showToast, reloadEvents } from '../store.js'
import { db } from '../db/index.js'
import { formatCN, weekday, WEEKDAY_NAMES, diffDays } from '../lib/date.js'
import { solarToLunar, lunarDateLabel } from '../lib/lunar.js'
import Icon from './Icon.vue'
import { resolveEventColor, resolveEventIcon, resolveEventIconStyle } from '../data/eventIcons.js'
import { lockBodyScroll } from '../lib/scrollLock.js'
import BgPicker from './BgPicker.vue'
import { useConfirm } from '../lib/confirm.js'
import { gradientCss } from '../lib/backgrounds.js'
import { renderShareImage, shareOrDownload } from '../lib/shareImage.js'

const props = defineProps({ event: { type: Object, required: true } })
const emit = defineEmits(['close', 'edit'])

const busy = ref(false)
const { ask: confirmAsk } = useConfirm()

/** 实时从 store 取最新事件（编辑弹层保存后 props.event 可能已过期） */
const live = computed(() => store.events.find((e) => e.id === props.event.id) || props.event)
const info = computed(() => computeEvent(live.value))
const cat = computed(() => categoryOf(live.value))
const color = computed(() => resolveEventColor(live.value, cat.value))
const icon = computed(() => resolveEventIcon(live.value, cat.value))
const iconStyle = computed(() => resolveEventIconStyle(live.value))

const repeatText = computed(() => ({
  none: '不重复',
  yearly: '每年',
  monthly: '每月',
  weekly: '每周',
  'lunar-yearly': '每年农历'
}[live.value.repeat] || '不重复'))

const countModeText = computed(() => ({ natural: '自然日', workday: '工作日', both: '自然日 + 工作日' }[live.value.countMode] || '自然日'))

const dateText = computed(() => {
  const d = live.value.date
  if (!d) return ''
  return `${formatCN(d)}（周${WEEKDAY_NAMES[weekday(d)]}）`
})

/** 农历行：农历事件用用户选的月日；公历事件显示当天对应的农历 */
const lunarText = computed(() => {
  const d = live.value.date
  if (!d) return ''
  const l = solarToLunar(d)
  const label = live.value.lunarMonth && live.value.lunarDay
    ? lunarDateLabel(Number(live.value.lunarMonth), Number(live.value.lunarDay), Number(live.value.lunarMonth) < 0)
    : l.text
  return label ? `${label}${l.festival ? ' · ' + l.festival : ''}` : ''
})

/* ---------- 背景与分享图 ---------- */
const bgPickerOpen = ref(false)
const sharing = ref(false)

/** Hero 背景：图片 > 渐变 > 默认（事件色淡渐变） */
const heroStyle = computed(() => {
  const bg = live.value.bg
  if (bg?.type === 'image' && bg.value) {
    return {
      backgroundImage: `linear-gradient(rgba(0,0,0,0.28), rgba(0,0,0,0.28)), url(${JSON.stringify(bg.value)})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      '--c': color.value,
      '--hero-fg': '#fff',
      '--hero-sub': 'rgba(255,255,255,0.82)',
      '--hero-disc': 'rgba(255,255,255,0.22)',
      '--hero-chip': 'rgba(255,255,255,0.18)',
      '--hero-btn-bg': 'rgba(255,255,255,0.22)'
    }
  }
  if (bg?.type === 'gradient' && gradientCss(bg.value)) {
    const css = gradientCss(bg.value)
    const deep = /-deep$|-vivid$/.test(bg.value)
    return {
      backgroundImage: css,
      '--c': deep ? '#fff' : color.value,
      '--hero-fg': deep ? '#fff' : 'var(--text)',
      '--hero-sub': deep ? 'rgba(255,255,255,0.8)' : 'var(--text-secondary)',
      '--hero-disc': deep ? 'rgba(255,255,255,0.2)' : color.value,
      '--hero-chip': deep ? 'rgba(255,255,255,0.16)' : 'color-mix(in srgb, var(--c) 12%, var(--bg-elevated))',
      '--hero-btn-bg': deep ? 'rgba(255,255,255,0.22)' : undefined
    }
  }
  return {
    background: `linear-gradient(160deg, color-mix(in srgb, ${color.value} 16%, var(--bg-elevated)), var(--bg-elevated) 70%)`,
    '--c': color.value,
    '--hero-fg': 'var(--text)',
    '--hero-sub': 'var(--text-secondary)',
    '--hero-disc': color.value,
    '--hero-chip': 'var(--accent-soft)'
  }
})

async function onBgUpdate(bg) {
  // bg 来自子组件的 reactive 对象，IndexedDB 无法克隆 Proxy，必须转成普通对象
  const next = bg ? { type: bg.type, value: bg.value } : null
  try {
    await db.events.update(live.value.id, { bg: next, updatedAt: Date.now() })
    await reloadEvents()
    showToast(bg ? '背景已更新' : '已恢复默认背景')
  } catch (err) {
    console.error(err)
    showToast('背景保存失败：' + (err?.message || err))
  }
}

async function saveImage() {
  if (sharing.value) return
  sharing.value = true
  try {
    const dataUrl = await renderShareImage({
      title: live.value.title,
      number: info.value?.primaryNumber ?? '',
      unit: unitLabel.value,
      headline: headline.value,
      dateText: dateText.value,
      chip: info.value?.workdays != null
        ? (info.value.workdays >= 0 ? `还有 ${info.value.workdays} 个工作日` : `已过 ${-info.value.workdays} 个工作日`)
        : '',
      color: color.value,
      bg: live.value.bg,
      icon: icon.value,
      iconStyle: iconStyle.value
    })
    const r = await shareOrDownload(dataUrl, `${live.value.title}-倒数日.png`)
    if (r === 'downloaded') showToast('已保存到下载')
    else if (r === 'aborted') showToast('已取消')
  } catch (err) {
    console.error(err)
    showToast('生成图片失败：' + (err?.message || err))
  } finally {
    sharing.value = false
  }
}

const isPast = computed(() => info.value && info.value.natural < 0)

const headline = computed(() => {
  if (!info.value) return ''
  const n = Math.abs(info.value.natural)
  if (info.value.isToday) return '就是今天'
  if (info.value.natural > 0) return n === 1 ? '明天' : `还有 ${n} 天`
  return n === 1 ? '昨天' : `已过 ${n} 天`
})

const unitLabel = computed(() => {
  if (!info.value) return ''
  if (info.value.primaryIsWorkday) return '个工作日'
  if (info.value.isToday) return '天 · 就是今天'
  if (info.value.natural === 1) return '天 · 明天'
  if (info.value.natural === -1) return '天 · 昨天'
  return info.value.natural > 0 ? '天' : '天 · 已过'
})

let unlock = null
onMounted(() => { unlock = lockBodyScroll() })
onBeforeUnmount(() => { unlock?.(); unlock = null })

async function patch(data, msg) {
  if (busy.value) return
  busy.value = true
  try {
    await db.events.update(live.value.id, { ...data, updatedAt: Date.now() })
    await reloadEvents()
    if (msg) showToast(msg)
    emit('close')
  } catch (err) {
    console.error(err)
    showToast('操作失败：' + (err?.message || err))
  } finally {
    busy.value = false
  }
}
async function archive() {
  const ok = await confirmAsk({ title: '归档这个倒数日？', message: '归档后不再出现在首页列表，可随时在「归档」里恢复。', confirmText: '归档' })
  if (ok) patch({ archived: true }, '已归档')
}
function unarchive() { patch({ archived: false }, '已恢复到倒数列表') }
async function hide() {
  const ok = await confirmAsk({ title: '隐藏这个倒数日？', message: '隐藏后不在首页显示，可在首页「隐藏」筛选里找到。', confirmText: '隐藏' })
  if (ok) patch({ hidden: true }, '已隐藏，可在首页「隐藏」中查看')
}
function unhide() { patch({ hidden: false }, '已取消隐藏') }

async function remove() {
  const ok = await confirmAsk({
    title: '删除这个倒数日？',
    message: `「${live.value.title || '这个倒数日'}」将被永久删除，无法恢复。`,
    confirmText: '删除', danger: true
  })
  if (!ok) return
  if (busy.value) return
  busy.value = true
  try {
    await db.events.delete(live.value.id)
    await reloadEvents()
    showToast('已删除')
    emit('close')
  } catch (err) {
    console.error(err)
    showToast('删除失败：' + (err?.message || err))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="detail" role="dialog" aria-modal="true">
    <header class="d-top">
      <button class="back" @click="emit('close')"><Icon name="chevron-left" :size="22" />返回</button>
      <span class="spacer"></span>
      <button class="edit" @click="emit('edit', live)"><Icon name="edit" :size="16" />编辑</button>
    </header>

    <div class="d-scroll" data-scroll>
      <div class="d-hero" :style="heroStyle">
        <div class="d-icon" :class="{ 'is-color': iconStyle === 'color' }"><Icon :name="icon" :size="30" :stroke="1.9" :variant="iconStyle" /></div>
        <h2>{{ live.title }}</h2>
        <p class="d-sub">{{ cat.name }}<template v-if="live.archived"> · 已归档</template><template v-if="live.hidden"> · 已隐藏</template></p>
        <div class="d-number" :class="{ past: isPast, work: info?.primaryIsWorkday }">
          <span class="n tnum">{{ info?.primaryNumber }}</span>
          <span class="u">{{ unitLabel }}</span>
        </div>
        <p class="d-headline">{{ headline }}</p>
        <div v-if="info && info.workdays != null" class="d-chips">
          <span class="chip"><Icon name="briefcase" :size="13" />{{ info.workdays >= 0 ? `还有 ${info.workdays} 个工作日` : `已过 ${-info.workdays} 个工作日` }}</span>
          <span v-if="info.adjustedTarget !== info.target" class="chip"><Icon name="arrowRight" :size="13" />顺延至 {{ info.adjustedTarget }}</span>
        </div>
        <div class="d-hero-actions">
          <button class="hero-btn" @click="bgPickerOpen = true"><Icon name="image" :size="15" />更换背景</button>
          <button class="hero-btn" :disabled="sharing" @click="saveImage"><Icon name="download" :size="15" />{{ sharing ? '生成中…' : '保存图片' }}</button>
        </div>
      </div>

      <div class="d-card">
        <div class="d-row"><span class="k"><Icon name="calendar" :size="15" />日期</span><span class="v">{{ dateText }}</span></div>
        <div class="d-row"><span class="k"><Icon name="moon-star" :size="15" />农历</span><span class="v">{{ lunarText }}</span></div>
        <div class="d-row"><span class="k"><Icon name="repeat" :size="15" />重复</span><span class="v">{{ repeatText }}<template v-if="live.until"> · 至 {{ live.until }}</template></span></div>
        <div class="d-row"><span class="k"><Icon name="tag" :size="15" />分类</span><span class="v"><i class="dot" :style="{ background: cat.color }"></i>{{ cat.name }}</span></div>
        <div class="d-row"><span class="k"><Icon name="clock" :size="15" />计数</span><span class="v">{{ countModeText }}<template v-if="live.adjustToWorkday"> · 非工作日顺延</template></span></div>
        <div v-if="live.note" class="d-row note"><span class="k"><Icon name="edit" :size="15" />备注</span><span class="v">{{ live.note }}</span></div>
      </div>
    </div>

    <BgPicker
      v-if="bgPickerOpen"
      :bg="live.bg || null"
      :accent="color"
      @update="onBgUpdate"
      @close="bgPickerOpen = false"
    />

    <footer class="d-foot">
      <button v-if="live.archived" class="btn sm secondary" @click="unarchive"><Icon name="restore" :size="15" />取消归档</button>
      <button v-else class="btn sm secondary" @click="archive"><Icon name="archive" :size="15" />归档</button>
      <button class="btn sm secondary" @click="live.hidden ? unhide() : hide()"><Icon name="eye-off" :size="15" />{{ live.hidden ? '取消隐藏' : '隐藏' }}</button>
      <button class="btn sm danger" @click="remove"><Icon name="trash" :size="15" />删除</button>
    </footer>
  </div>
</template>

<style scoped>
.detail {
  position: fixed; inset: 0; z-index: 90;
  background: var(--bg);
  display: flex; flex-direction: column;
  animation: pageIn 0.22s ease;
  overflow: hidden;
}
@keyframes pageIn { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }

.d-top {
  display: flex; align-items: center; gap: 8px;
  padding: calc(var(--safe-top) + 12px) 16px 10px;
  flex: none;
}
.back { display: inline-flex; align-items: center; gap: 2px; color: var(--accent); font-size: 15px; font-weight: 500; padding: 6px 4px 6px 0; }
.spacer { flex: 1; }
.edit { display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font-size: 15px; font-weight: 500; padding: 6px 0 6px 4px; }

.d-scroll { flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 20px 16px; }
.d-hero {
  position: relative;
  display: flex; flex-direction: column; align-items: center; text-align: center;
  padding: 22px 16px 16px;
  border-radius: var(--radius-lg);
  background: linear-gradient(160deg, color-mix(in srgb, var(--c) 16%, var(--bg-elevated)), var(--bg-elevated) 70%);
  border: 1px solid color-mix(in srgb, var(--c) 22%, var(--border));
  overflow: hidden;
  transition: background 0.25s;
}
.d-icon {
  width: 64px; height: 64px; border-radius: 50%; color: #fff;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--hero-disc, var(--c));
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18);
  margin-bottom: 14px;
}
.d-icon.is-color { background: var(--bg-elevated); color: var(--text); box-shadow: 0 0 0 1px color-mix(in srgb, var(--c) 30%, transparent), 0 8px 20px rgba(0, 0, 0, 0.12); }
.d-hero h2 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.01em; color: var(--hero-fg, var(--text)); }
.d-sub { margin: 4px 0 0; font-size: 12px; color: var(--hero-sub, var(--text-secondary)); }
.d-number { display: flex; align-items: baseline; gap: 8px; margin-top: 18px; }
.d-number .u { font-size: 16px; font-weight: 500; color: var(--hero-sub, var(--text-secondary)); white-space: nowrap; }
.d-number .n {
  font-size: 72px; font-weight: 700; letter-spacing: -0.04em; line-height: 1;
  color: var(--hero-fg, var(--c)); font-variant-numeric: tabular-nums;
}
.d-number.past .n { color: var(--hero-sub, var(--text-tertiary)); }
.d-number.work .n { color: var(--hero-fg, var(--work)); }
.d-headline { margin: 6px 0 0; font-size: 14px; color: var(--hero-sub, var(--text-secondary)); }
.d-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 12px; }
.chip {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 12px; color: var(--hero-sub, var(--text-secondary));
  background: var(--hero-chip, var(--bg-sunken)); padding: 5px 10px; border-radius: 999px;
}
.d-hero-actions {
  display: flex; justify-content: center; gap: 8px; margin-top: 16px;
}
/* 按钮用半透明底 + 模糊：不跟事件色撞色，任何背景上都协调（类似 iOS 玻璃按钮） */
.hero-btn {
  display: inline-flex; align-items: center; gap: 5px;
  height: 32px; padding: 0 12px; border-radius: 999px;
  font-size: 12px; font-weight: 500;
  color: var(--hero-fg, var(--text));
  background: var(--hero-btn-bg, color-mix(in srgb, var(--text) 7%, transparent));
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--hero-fg, var(--text)) 12%, transparent);
  transition: transform 0.1s, opacity 0.15s;
}
.hero-btn:disabled { opacity: 0.55; }
.hero-btn:active { transform: scale(0.96); }
.d-card {
  margin-top: 14px;
  background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-md);
  padding: 4px 16px; box-shadow: var(--shadow-sm);
}
.d-row { display: flex; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 14px; }
.d-row:last-child { border-bottom: none; }
.d-row .k { width: 64px; flex: none; display: inline-flex; align-items: center; gap: 6px; color: var(--text-tertiary); font-size: 13px; }
.d-row .v { flex: 1; color: var(--text); text-align: right; }
.d-row.note .v { text-align: left; white-space: pre-wrap; word-break: break-word; line-height: 1.55; }
.d-row .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 6px; vertical-align: 1px; }

.d-foot {
  flex: none; display: flex; gap: 8px;
  padding: 12px 16px calc(var(--safe-bottom) + 14px);
  border-top: 1px solid var(--border);
  background: var(--bg);
}
.d-foot .btn { flex: 1; padding: 0 6px; }
</style>
