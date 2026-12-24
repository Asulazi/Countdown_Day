/**
 * 锁定 / 解锁页面背景滚动（弹层打开期间）
 *
 * iOS Safari 对 html/body 设 overflow:hidden 基本无效（document 依旧能被手指拖动，
 * 而且从屏幕顶端往下拉会触发 Safari 的橡皮筋与地址栏收缩）。
 * 这里用 iOS 上唯一稳定的方式：把 body 变成 position:fixed 并用 top 抵消当前滚动位置，
 * 关闭时还原并 scrollTo 回原处。同时保留 overflow:hidden 作为其他浏览器的双保险。
 *
 * 返回 unlock 函数；可重入（多个弹层嵌套时只有最外层真正解锁）。
 */

let lockCount = 0
let state = null

export function lockBodyScroll() {
  lockCount++
  if (lockCount > 1) return () => unlockBodyScroll()

  const doc = document.documentElement
  const body = document.body
  const scrollY = window.scrollY || window.pageYOffset || 0
  const scrollX = window.scrollX || window.pageXOffset || 0

  state = {
    htmlOverflow: doc.style.overflow,
    bodyOverflow: body.style.overflow,
    bodyPosition: body.style.position,
    bodyTop: body.style.top,
    bodyLeft: body.style.left,
    bodyWidth: body.style.width,
    scrollY,
    scrollX
  }

  doc.style.overflow = 'hidden'
  body.style.overflow = 'hidden'
  body.classList.add('sheet-open')

  // iOS Safari：固定 body 并抵消滚动位置，页面看起来原地不动，但无法再被拖动
  if (isIosSafariLike()) {
    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.left = `-${scrollX}px`
    body.style.width = '100%'
    // 锁定瞬间把 document 滚回 0，防止视觉跳一下
    window.scrollTo(0, 0)
  }
  return () => unlockBodyScroll()
}

export function unlockBodyScroll() {
  if (lockCount === 0) return
  lockCount--
  if (lockCount > 0 || !state) return

  const doc = document.documentElement
  const body = document.body
  doc.style.overflow = state.htmlOverflow
  body.style.overflow = state.bodyOverflow
  body.style.position = state.bodyPosition
  body.style.top = state.bodyTop
  body.style.left = state.bodyLeft
  body.style.width = state.bodyWidth
  body.classList.remove('sheet-open')
  window.scrollTo(state.scrollX, state.scrollY)
  state = null
}

function isIosSafariLike() {
  const ua = navigator.userAgent || ''
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  // 所有 iOS 浏览器（Safari / Chrome / 微信 / 主屏 PWA）内核都是 WebKit，都需要这一套
  if (iOS) return true
  // Android Chrome / 桌面：overflow:hidden 已足够，且 body:fixed 会改变布局高度；仅在触摸设备兜底
  return false
}

/**
 * 给弹层背景绑 touchmove 拦截：手指在遮罩上滑动时不滚动页面，
 * 但弹层内部可滚动区域（.sheet-body / [data-scroll]）正常滚动。
 * 用 passive:false 才能 preventDefault。
 */
export function blockBackdropTouchMove(e) {
  const t = e.target
  if (t instanceof Element && t.closest('.sheet-body, [data-scroll]')) return
  e.preventDefault()
}