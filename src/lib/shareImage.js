/**
 * 分享图生成：把详情页 Hero 画成一张 1080×1440 的图片
 *
 * - 背景支持预设渐变（与 backgrounds.js 的 3 个变体同一套算法）与自定义图片（cover 裁切 + 暗罩）
 * - 文字配色根据背景明暗自动切换
 * - 输出 PNG dataURL，由调用方决定 share / download
 */
import { hexToRgb, normalizeHex, gradientCss, gradientIsDark, mix } from './backgrounds.js'
import { ICON_PATHS, colorParts, colorPalette } from '../components/icons.js'

const W = 1080
const H = 1440

function toRgb(c) {
  if (c.startsWith('#')) {
    const [r, g, b] = hexToRgb(normalizeHex(c)) || [141, 153, 174]
    return [r, g, b]
  }
  const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(c)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [141, 153, 174]
}

/** 从 CSS linear-gradient 字符串中取出首尾两个颜色 */
function parseGradientStops(css) {
  const matches = [...String(css).matchAll(/(#[0-9a-f]{6}|rgb\([^)]*\))/gi)].map((m) => m[0])
  if (matches.length < 2) return null
  return [toRgb(matches[0]), toRgb(matches[matches.length - 1])]
}

/**
 * 背景是否为深色底（决定文字用白色还是深色）。
 * 与详情页 Hero 的判定完全一致：
 *  - 图片：统一配 42% 暗罩，按深色底处理
 *  - 预设渐变：-vivid / -deep 为深色底；-soft 为浅色底
 *  - 无自定义背景（默认）：淡色渐变 + 深色文字
 */
function isDarkBackground(bg) {
  if (bg?.type === 'image') return true
  if (bg?.type === 'gradient' && gradientIsDark(bg.value)) return true
  return false
}

/** 无自定义背景时的默认背景：与详情页 Hero 完全相同的淡色渐变（事件色 16% 混入卡片底色） */
function defaultHeroGradient(color) {
  const c = normalizeHex(color)
  const a = mix(c, '#ffffff', 0.84)
  const b = mix(c, '#ffffff', 0.94)
  return { stops: [rgbCssToRgb(a), rgbCssToRgb(b)] }
}

/** rgb(r, g, b) -> [r, g, b] */
function rgbCssToRgb(css) {
  const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(String(css || ''))
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [247, 245, 240]
}

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** 生成图标 SVG 字符串（线条 / 3D / 彩色 三种风格），供 canvas drawImage（Safari 支持） */
function iconSvgMarkup(key, style, color, size) {
  const inner = ICON_PATHS[key] || ICON_PATHS.tag
  const cap = 'stroke-linecap="round" stroke-linejoin="round"'
  if (style === 'color') {
    const [a, b, c, s] = colorPalette(key)
    const parts = colorParts(key)
    const fills = parts
      .map((p) => `<g fill="${{ a, b, c, s }[p.role]}" fill-rule="evenodd">${p.inner}</g>`)
      .join('')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">` +
      `<g fill="none" stroke="${s}" stroke-width="1.7" ${cap}>${inner}</g>` +
      fills +
      `<g fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="0.8" ${cap} transform="translate(-0.35,-0.45)">${inner}</g>` +
      `</svg>`
  }
  if (style === '3d') {
    const darken = (hex, t) => {
      const [r, g, b] = hexToRgb(normalizeHex(hex))
      const k = (v) => Math.round(v * (1 - t))
      return `rgb(${k(r)},${k(g)},${k(b)})`
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none">` +
      `<g fill="${darken(color, 0.55)}" fill-opacity="0.3" stroke="${darken(color, 0.45)}" stroke-width="2.5" ${cap} transform="translate(1.1,1.4)">${inner}</g>` +
      `<g fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.9" ${cap}>${inner}</g>` +
      `<g fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="1" ${cap} transform="translate(-0.5,-0.6)">${inner}</g>` +
      `</svg>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" ${cap}>${inner}</svg>`
}

/** 把图标画到 canvas：转成 dataURL 后 drawImage */
async function drawIcon(ctx, markup, size, x, y) {
  if (!markup) return
  const img = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup))
  ctx.drawImage(img, x, y, size, size)
}

/**
 * 生成分享图
 * @returns {Promise<string>} PNG dataURL
 */
export async function renderShareImage(opt) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  /* ---------- 背景 ---------- */
  let painted = false
  if (opt.bg?.type === 'image' && opt.bg.value) {
    try {
      const img = await loadImg(opt.bg.value)
      const scale = Math.max(W / img.width, H / img.height)
      const w = img.width * scale
      const h = img.height * scale
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h)
      ctx.fillStyle = 'rgba(0,0,0,0.42)'
      ctx.fillRect(0, 0, W, H)
      painted = true
    } catch { /* 图片损坏则回退到渐变 */ }
  }
  if (!painted) {
    const preset = opt.bg?.type === 'gradient' ? parseGradientStops(gradientCss(opt.bg.value)) : null
    const stops = preset || defaultHeroGradient(opt.color).stops
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, `rgb(${stops[0].join(',')})`)
    g.addColorStop(1, `rgb(${stops[1].join(',')})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  const dark = isDarkBackground(opt.bg)
  const textMain = dark ? '#ffffff' : '#1f1d1a'
  const textSub = dark ? 'rgba(255,255,255,0.72)' : 'rgba(40,36,30,0.62)'
  const discBg = dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.85)'
  const discFg = dark ? '#ffffff' : normalizeHex(opt.color)

  /* ---------- 顶部图标圆片 ---------- */
  const discR = 75
  ctx.fillStyle = discBg
  ctx.beginPath()
  ctx.arc(W / 2, 300, discR, 0, Math.PI * 2)
  ctx.fill()
  const iconSize = 70
  // 彩色风格图标自带配色，圆片底用浅色以衬托
  const iconStyle = opt.iconStyle || 'line'
  if (iconStyle === 'color') {
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.9)'
    ctx.beginPath()
    ctx.arc(W / 2, 300, discR, 0, Math.PI * 2)
    ctx.fill()
  }
  const iconMarkup = iconSvgMarkup(opt.icon, iconStyle, normalizeHex(opt.color), iconSize * 2)
  await drawIcon(ctx, iconMarkup, iconSize, W / 2 - iconSize / 2, 300 - iconSize / 2)

  const FONT = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif'

  /* ---------- 文字 ---------- */
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = textMain
  ctx.font = `600 46px ${FONT}`
  ctx.fillText(opt.title || '', W / 2, 430)

  // 大数字（居中），单位放右侧
  const numSize = 300
  const numText = String(opt.number ?? '')
  ctx.font = `700 ${numSize}px ${FONT}`
  const numW = ctx.measureText(numText).width
  ctx.font = `500 56px ${FONT}`
  const unit = opt.unit || ''
  const unitW = ctx.measureText(unit).width
  const groupW = numW + (unit ? 16 + unitW : 0)
  const groupX = W / 2 - groupW / 2
  ctx.font = `700 ${numSize}px ${FONT}`
  ctx.textAlign = 'left'
  ctx.fillText(numText, groupX, 690)
  if (unit) {
    ctx.font = `500 56px ${FONT}`
    ctx.fillStyle = textSub
    ctx.fillText(unit, groupX + numW + 16, 735)
    ctx.fillStyle = textMain
  }

  ctx.textAlign = 'center'
  ctx.font = `400 44px ${FONT}`
  ctx.fillStyle = textSub
  ctx.fillText(opt.headline || '', W / 2, 880)

  if (opt.chip) {
    ctx.font = `500 32px ${FONT}`
    const cw = ctx.measureText(opt.chip).width + 64
    const cx = W / 2 - cw / 2
    roundRect(ctx, cx, 940, cw, 72, 36)
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.06)'
    ctx.fill()
    ctx.fillStyle = textSub
    ctx.fillText(opt.chip, W / 2, 976)
  }

  ctx.font = `400 38px ${FONT}`
  ctx.fillStyle = textSub
  ctx.fillText(opt.dateText || '', W / 2, 1090)

  /* ---------- 底部署名 ---------- */
  ctx.font = `500 28px ${FONT}`
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.35)'
  ctx.fillText('倒数日 · Countdown Day', W / 2, H - 70)

  return canvas.toDataURL('image/png')
}

/** 把 dataURL 转成 File（给 navigator.share 用） */
export function dataUrlToFile(dataUrl, filename) {
  const [head, b64] = String(dataUrl).split(',')
  const mime = /data:(.*?);/.exec(head)?.[1] || 'image/png'
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new File([bytes], filename, { type: mime })
}

/** 分享 / 下载图片：优先 navigator.share（iOS 原生分享面板），不支持则走 <a download> */
export async function shareOrDownload(dataUrl, filename) {
  const file = dataUrlToFile(dataUrl, filename)
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return 'shared'
    } catch (err) {
      if (err?.name === 'AbortError') return 'aborted'
    }
  }
  // 桌面 / 不支持文件分享的浏览器：直接下载
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  return 'downloaded'
}
