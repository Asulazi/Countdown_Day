/**
 * 详情页背景（预设渐变 + 自定义图片）
 *
 * event.bg = { type: 'gradient', value: 'g1' } | { type: 'image', value: dataURL }
 * 渐变预设不绑定事件色，而是按色调分 12 组，每组 3 个变体（纯色深浅 / 柔和 / 对比）
 */
import { EVENT_COLORS } from '../data/eventIcons.js'

/** 按事件色调生成 3 个渐变变体：柔和、鲜明、深沉 */
export function gradientVariants(hex) {
  const c = normalizeHex(hex)
  return [
    { key: `${c}-soft`, css: `linear-gradient(160deg, ${mix(c, '#ffffff', 0.72)} 0%, ${mix(c, '#ffffff', 0.5)} 55%, ${mix(c, '#ffffff', 0.86)} 100%)`, tone: '柔和' },
    { key: `${c}-vivid`, css: `linear-gradient(150deg, ${mix(c, '#ffffff', 0.15)} 0%, ${c} 60%, ${mix(c, '#000000', 0.22)} 100%)`, tone: '鲜明' },
    { key: `${c}-deep`, css: `linear-gradient(160deg, ${mix(c, '#000000', 0.3)} 0%, ${mix(c, '#000000', 0.62)} 100%)`, tone: '深邃' }
  ]
}

/** 12 个事件色 × 3 变体 = 36 个渐变预设 */
export function gradientPresets() {
  const out = []
  for (const col of EVENT_COLORS) {
    for (const v of gradientVariants(col.value)) out.push({ ...v, color: col.value, colorName: col.name })
  }
  return out
}

export function gradientCss(key) {
  if (!key) return ''
  const hit = gradientPresets().find((g) => g.key === key)
  return hit?.css || ''
}

export function normalizeHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim())
  return m ? '#' + m[1].toLowerCase() : '#8d99ae'
}

export function mix(a, b, t) {
  const [r1, g1, b1] = hexToRgb(normalizeHex(a))
  const [r2, g2, b2] = hexToRgb(normalizeHex(b))
  const r = Math.round(r1 + (r2 - r1) * t)
  const g = Math.round(g1 + (g2 - g1) * t)
  const bl = Math.round(b1 + (b2 - b1) * t)
  return `rgb(${r}, ${g}, ${bl})`
}

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''))
  if (!m) return null
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)]
}

/** 深色文字 / 浅色文字 判定（给 Hero 上的文字配色） */
export function isDarkColor(hex) {
  const rgb = hexToRgb(normalizeHex(hex))
  if (!rgb) return false
  const [r, g, b] = rgb
  return 0.2126 * r + 0.7152 * g + 0.7172 * b < 140
}

/** 读取用户选的图片为 dataURL（自动压缩到最长边 1600px，JPEG 0.85） */
export async function fileToBackground(file, { maxSize = 1600, quality = 0.85 } = {}) {
  if (!file || !file.type.startsWith('image/')) throw new Error('请选择图片文件')
  const url = await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(new Error('读取图片失败'))
    r.readAsDataURL(file)
  })
  const img = await loadImage(url)
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
  const w = Math.round(img.width * scale)
  const h = Math.round(img.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', quality)
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

/** 判断渐变预设是否「深色底」（文字需要反白） */
export function gradientIsDark(key) {
  const hit = gradientPresets().find((g) => g.key === key)
  if (!hit) return false
  return hit.key.endsWith('-deep') || hit.key.endsWith('-vivid')
}
