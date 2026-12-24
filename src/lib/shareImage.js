/**
 * 分享图生成：把详情页 Hero 画成一张 1080×1440 的图片
 *
 * - 背景支持预设渐变（与 backgrounds.js 的 3 个变体同一套算法）与自定义图片（cover 裁切 + 暗罩）
 * - 文字配色根据背景明暗自动切换
 * - 输出 PNG dataURL，由调用方决定 share / download
 */
import { hexToRgb, normalizeHex, gradientCss, gradientIsDark } from './backgrounds.js'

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

/** 背景整体亮度（判断文字用深色还是白色） */
/**
 * 背景整体亮度（判断文字用深色还是白色）
 * 渐变预设直接按 key 后缀判定（与详情页 Hero 保持一致）：-soft 浅底深字，-vivid / -deep 深底白字
 */
function bgLuminance(bg) {
  if (bg?.type === 'image') return 0.2 // 图片底统一按深色处理，配暗罩更稳妥
  if (bg?.type === 'gradient') {
    if (gradientIsDark(bg.value)) return 0.2
    if (/-soft$/.test(bg.value)) return 0.85
  }
  const stops = bg?.type === 'gradient' ? parseGradientStops(gradientCss(bg.value)) : null
  if (!stops) return 0.6
  const lum = (rgb) => (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255
  return (lum(stops[0]) + lum(stops[1])) / 2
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

/** 把 SVG inner 画到 canvas：转成 dataURL 后 drawImage（Safari 支持） */
async function drawIcon(ctx, svgInner, size, color, x, y) {
  if (!svgInner) return
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${svgInner}</svg>`
  const img = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))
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
    const stops = parseGradientStops(opt.bg?.type === 'gradient' ? gradientCss(opt.bg.value) : '') || [toRgb(normalizeHex(opt.color)), [30, 27, 24]]
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, `rgb(${stops[0].join(',')})`)
    g.addColorStop(1, `rgb(${stops[1].join(',')})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  const dark = bgLuminance(opt.bg) < 0.55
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
  await drawIcon(ctx, opt.iconSvg, iconSize, discFg, W / 2 - iconSize / 2, 300 - iconSize / 2)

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
