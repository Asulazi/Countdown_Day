<script setup>
/**
 * 事件图标 / 颜色选择页（全屏）
 *
 * - 顶部：「返回」+ 搜索框；搜到关键词时只显示匹配的图标
 * - 中部：按分类分组的图标网格（每行 5 个），当前图标高亮
 * - 底部：32 色调色板（浅色系在前，9 列网格），选中即预览
 * - 图标风格：「线条」/「3D」/「彩色」三种渲染
 *     · 线条：统一描边
 *     · 3D：阴影 + 填充 + 高光叠层（用事件色）
 *     · 彩色：emoji 风多色填充，自带配色，不随事件色变化
 * - 任何选择都实时 emit('update', { icon, color, iconStyle })，父组件即时预览；返回时 emit('close')
 */
import { ref, computed } from 'vue'
import { EVENT_ICON_GROUPS, EVENT_COLORS, ICON_STYLES } from '../data/eventIcons.js'
import Icon from './Icon.vue'
import { lockBodyScroll } from '../lib/scrollLock.js'
import { onBeforeUnmount, onMounted } from 'vue'

const props = defineProps({
  icon: { type: String, default: 'tag' },
  color: { type: String, default: '#e07a5f' },
  iconStyle: { type: String, default: 'line' }
})
const emit = defineEmits(['update', 'close'])

const icon = ref(props.icon || 'tag')
const color = ref(props.color || '#e07a5f')
const style = ref(ICON_STYLES.includes(props.iconStyle) ? props.iconStyle : 'line')
const keyword = ref('')
const STYLE_TABS = [
  { value: 'line', label: '线条' },
  { value: '3d', label: '3D' },
  { value: 'color', label: '彩色' }
]
const isColor = computed(() => style.value === 'color')

const groups = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return EVENT_ICON_GROUPS
  return EVENT_ICON_GROUPS.map((g) => ({ ...g, icons: g.icons.filter((i) => i.label.includes(keyword.value.trim()) || i.key.includes(k)) }))
    .filter((g) => g.icons.length)
})

function emitChange() {
  emit('update', { icon: icon.value, color: color.value, iconStyle: style.value })
}
function pickIcon(key) {
  icon.value = key
  emitChange()
}
function pickColor(v) {
  color.value = v
  emitChange()
}
function setStyle(v) {
  style.value = v
  emitChange()
}
let unlock = null
onMounted(() => { unlock = lockBodyScroll() })
onBeforeUnmount(() => { unlock?.(); unlock = null })
</script>

<template>
  <div class="picker-page" role="dialog" aria-modal="true" aria-label="选择图标">
    <header class="picker-top">
      <div class="side left"><button class="back" @click="emit('close')"><Icon name="chevron-left" :size="22" />返回</button></div>
      <span class="title"><span class="title-preview" :class="{ color: isColor }" :style="{ background: isColor ? undefined : color }"><Icon :name="icon" :size="18" :stroke="2" :variant="style" /></span>选择图标</span>
      <div class="side right"><div class="style-seg" role="tablist" aria-label="图标风格">
        <button
          v-for="t in STYLE_TABS"
          :key="t.value"
          role="tab"
          :aria-selected="style === t.value"
          :class="{ active: style === t.value }"
          @click="setStyle(t.value)"
        >{{ t.label }}</button>
      </div></div>
    </header>

    <div class="picker-search">
      <Icon name="search" :size="16" />
      <input v-model="keyword" type="search" placeholder="搜索图标，如：生日、飞机" />
    </div>

    <div class="picker-body">
      <section v-for="g in groups" :key="g.name" class="group">
        <h4>{{ g.name }}</h4>
        <div class="grid">
          <button
            v-for="ic in g.icons"
            :key="g.name + ic.key"
            class="cell"
            :class="{ active: icon === ic.key }"
            :style="{ '--c': color }"
            @click="pickIcon(ic.key)"
          >
            <span class="disc" :class="{ color: isColor }"><Icon :name="ic.key" :size="22" :stroke="1.9" :variant="style" /></span>
            <span class="cell-label">{{ ic.label }}</span>
          </button>
        </div>
      </section>
      <div v-if="!groups.length" class="no-result">没有匹配的图标</div>
    </div>

    <footer class="picker-foot">
      <div v-if="isColor" class="foot-hint">彩色图标自带配色，不随事件颜色变化</div>
      <div class="colors">
        <button
          v-for="c in EVENT_COLORS"
          :key="c.key"
          class="swatch"
          :class="{ active: color === c.value }"
          :style="{ background: c.value }"
          :aria-label="c.name"
          @click="pickColor(c.value)"
        ><Icon v-if="color === c.value" name="check" :size="14" :stroke="2.6" /></button>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.picker-page {
  position: fixed; inset: 0; z-index: 110;
  background: var(--bg);
  display: flex; flex-direction: column;
  animation: pageIn 0.22s ease;
  overflow: hidden;
}
@keyframes pageIn { from { opacity: 0; transform: translateX(12px); } to { opacity: 1; transform: none; } }

.picker-top {
  position: relative;
  display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
  padding: calc(var(--safe-top) + 12px) 16px 10px;
  flex: none;
}
/* 左右两侧等宽（1fr），标题才不会被右侧胶囊挤偏 */
.side { min-width: 0; display: flex; align-items: center; }
.side.right { justify-content: flex-end; }
.back { display: inline-flex; align-items: center; gap: 2px; color: var(--accent); font-size: 15px; font-weight: 500; padding: 6px 4px 6px 0; }
/* 标题绝对居中，不受左右按钮宽度影响；预览小圆片嵌在标题左侧 */
.title {
  margin: 0 6px;
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 15px; font-weight: 600; pointer-events: none; white-space: nowrap;
}
.title-preview {
  width: 22px; height: 22px; border-radius: 50%; color: #fff; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  box-shadow: var(--shadow-sm);
}
.style-seg {
  display: flex; padding: 2px; border-radius: 999px;
  background: var(--bg-sunken);
}
.style-seg button {
  height: 26px; padding: 0 8px; border-radius: 999px;
  font-size: 11.5px; font-weight: 600; letter-spacing: 0;
  color: var(--text-secondary); transition: all 0.15s; white-space: nowrap;
}
.style-seg button.active { color: #fff; background: var(--text); }
.title-preview.color { background: var(--bg-sunken); color: var(--text); }

.picker-search {
  display: flex; align-items: center; gap: 8px;
  margin: 4px 16px 8px; padding: 0 12px;
  background: var(--bg-sunken); border-radius: var(--radius-sm);
  color: var(--text-tertiary);
}
.picker-search input { background: transparent; border: none; padding: 9px 0; font-size: 14px; }
.picker-search input:focus { background: transparent; }

.picker-body {
  flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch;
  padding: 4px 12px 16px;
}
.group h4 {
  margin: 14px 4px 6px; font-size: 12px; font-weight: 600;
  color: var(--text-tertiary); letter-spacing: 0.04em;
}
.grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px 4px; }
.cell {
  display: flex; flex-direction: column; align-items: center; gap: 5px;
  padding: 8px 2px 7px; border-radius: var(--radius-sm);
  transition: background 0.12s;
}
.cell:active { background: var(--bg-sunken); }
.cell.active { background: color-mix(in srgb, var(--c) 12%, transparent); }
.disc {
  width: 44px; height: 44px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--c) 14%, var(--bg-elevated));
  color: var(--c);
  transition: all 0.15s;
}
.cell.active .disc { background: var(--c); color: #fff; transform: scale(1.06); box-shadow: 0 4px 12px color-mix(in srgb, var(--c) 40%, transparent); }
.disc.color { background: var(--bg-sunken); }
.cell.active .disc.color { background: var(--bg-elevated); color: var(--text); box-shadow: 0 0 0 2px var(--c); }
.cell-label { font-size: 11px; color: var(--text-secondary); white-space: nowrap; }
.cell.active .cell-label { color: var(--text); font-weight: 500; }

.no-result { text-align: center; color: var(--text-tertiary); padding: 40px 0; font-size: 13px; }

.foot-hint { font-size: 11px; color: var(--text-tertiary); text-align: center; margin-bottom: 8px; }
.picker-foot {
  flex: none; padding: 10px 16px calc(var(--safe-bottom) + 14px);
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
}
/* 固定 9 列网格，避免换行后出现孤行（比如第二行只剩 1 个） */
.colors { display: grid; grid-template-columns: repeat(9, 1fr); justify-items: center; gap: 10px 0; }
.swatch {
  width: 28px; height: 28px; border-radius: 50%; flex: none; color: #fff;
  display: inline-flex; align-items: center; justify-content: center;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
  transition: transform 0.12s;
}
.swatch.active { transform: scale(1.14); box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px currentColor; }
</style>
