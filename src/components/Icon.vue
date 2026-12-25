<script setup>
import { computed } from 'vue'
import { ICON_PATHS, colorParts, colorPalette, partColor } from './icons.js'

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 20 },
  stroke: { type: [Number, String], default: 1.8 },
  /**
   * 图标风格：
   *  - line（默认）：统一线条
   *  - 3d：立体风格 —— 底层深色偏移阴影 + 顶层填充高光，模拟 iOS 图标的浮雕感
   *  - color：彩色 emoji 风 —— 多分区填充 + 深色描边 + 高光，配色见 icons.js colorPalette
   */
  variant: { type: String, default: 'line' }
})

const path = computed(() => ICON_PATHS[props.name] || ICON_PATHS.tag)
const is3d = computed(() => props.variant === '3d')
const isColor = computed(() => props.variant === 'color')
const parts = computed(() => (isColor.value ? colorParts(props.name) : []))
const palette = computed(() => {
  const [a, b, c, s] = colorPalette(props.name)
  return { a, b, c, s }
})
/** 每个填充部件的颜色列表（下标 = 第几个填充部件） */
const fillColors = computed(() => {
  const p = palette.value
  return parts.value.map((x) => (x.role === 'f' ? partColor(props.name, x.fillIdx, p) : ''))
})
</script>

<template>
  <svg
    v-if="!is3d && !isColor"
    class="icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    v-html="path"
  />
  <!-- 3D 风格：同一套路径，叠加「阴影层 + 主体层 + 高光层」 -->
  <svg
    v-else-if="is3d"
    class="icon icon-3d"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <g class="l-shadow" :stroke-width="Number(stroke) + 0.6" v-html="path" />
    <g class="l-body" :stroke-width="stroke" v-html="path" />
    <g class="l-hi" :stroke-width="Math.max(0.8, Number(stroke) - 0.9)" v-html="path" />
  </svg>
  <!-- 彩色风格：每个分区单独填充，统一深色描边 + 左上高光 -->
  <svg
    v-else
    class="icon icon-color"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :style="{ '--ic-a': palette.a, '--ic-b': palette.b, '--ic-c': palette.c, '--ic-s': palette.s }"
    aria-hidden="true"
  >
    <g class="c-stroke" :stroke-width="Math.max(1, Number(stroke) * 0.9)" v-html="path" />
    <g class="c-fill">
      <g v-for="(p, i) in parts" :key="i" :class="'c-' + p.role" :style="p.role === 'f' ? { fill: fillColors[i] } : undefined" v-html="p.inner" />
    </g>
    <g class="c-hi" :stroke-width="Math.max(0.6, Number(stroke) * 0.45)" v-html="path" />
  </svg>
</template>

<style scoped>
.icon {
  display: inline-block;
  flex: none;
  vertical-align: middle;
}
/* 3D：阴影层向右下偏移，用半透明深色；主体层用当前色填充+描边；高光层向左上偏移，细白线 */
.icon-3d { overflow: visible; }
.icon-3d .l-shadow {
  stroke: color-mix(in srgb, currentColor 55%, #000);
  fill: color-mix(in srgb, currentColor 30%, #000);
  stroke-linecap: round;
  stroke-linejoin: round;
  transform: translate(1.1px, 1.4px);
}
.icon-3d .l-body {
  stroke: currentColor;
  fill: color-mix(in srgb, currentColor 22%, transparent);
  stroke-linecap: round;
  stroke-linejoin: round;
}
.icon-3d .l-hi {
  stroke: rgba(255, 255, 255, 0.85);
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform: translate(-0.5px, -0.6px);
}

/* 彩色：填充层按角色上色，描边层统一深色，高光层左上细白线 */
.icon-color { overflow: visible; }
.icon-color .c-fill .c-s { fill: var(--ic-s); }
.icon-color .c-fill * { fill-rule: evenodd; }
.icon-color .c-stroke {
  fill: none;
  stroke: var(--ic-s);
  stroke-linecap: round;
  stroke-linejoin: round;
}
.icon-color .c-hi {
  fill: none;
  stroke: rgba(255, 255, 255, 0.55);
  stroke-linecap: round;
  stroke-linejoin: round;
  transform: translate(-0.35px, -0.45px);
}
</style>