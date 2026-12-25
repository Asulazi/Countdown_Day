/**
 * UI 回归冒烟测试：验证用户反馈的界面问题是否修复
 * 用法：node scripts/ui-check.mjs   （需 dev 服务器跑在 5175：npm run dev -- --port 5175）
 */
import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { APP_VERSION, CHANGELOG } from '../src/data/changelog.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SHOTS = path.join(ROOT, 'shots', 'ui')
mkdirSync(SHOTS, { recursive: true })
const BASE = process.env.BASE_URL || 'http://localhost:5175/Countdown_Day/'

const errors = []
let browser
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? '  — ' + detail : ''}`)
}

try {
  browser = await chromium.launch()
  const context = await browser.newContext({ ...devices['iPhone 14'] })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  // 预期内的 404：未内置年份的在线兜底探测（国务院尚未公布）
  const isExpected404 = (url) => /data\/workdays\/\d{4}\.json|holiday-cn/.test(url)
  page.on('response', (r) => {
    if (r.status() === 404 && !isExpected404(r.url())) errors.push(`404: ${r.url()}`)
  })
  page.on('requestfailed', (r) => {
    const u = r.url()
    if (/data\/workdays\/|holiday-cn/.test(u)) return
    errors.push(`requestfailed: ${u} ${r.failure()?.errorText || ''}`)
  })
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const t = m.text()
    if (/Failed to load resource/.test(t)) return // 上面 response 事件已精确记录
    errors.push('console: ' + t)
  })

/**
 * 在滚轮列里点选某一项（测试用）
 * .wp-item 被 transform 移出列容器时 Playwright 判定不可见，这里按坐标操作：
 * 先把目标项拖进可视区，再点一下让它吸附居中。
 */
async function pickWheelItem(page, ariaLabel, text) {
  const col = page.locator(`.wp[aria-label="${ariaLabel}"]`)
  const box = await col.boundingBox()
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  const probe = () => page.evaluate(({ ariaLabel, text }) => {
    const wp = document.querySelector(`.wp[aria-label="${ariaLabel}"]`)
    if (!wp) return null
    const items = [...wp.querySelectorAll('.wp-item')]
    const hit = items.find((x) => x.textContent.trim() === text) || items.find((x) => x.textContent.trim().startsWith(text))
    if (!hit) return null
    const r = hit.getBoundingClientRect()
    const a = wp.querySelector('.wp-item.active')?.getBoundingClientRect()
    return { y: r.y + r.height / 2, activeY: a ? a.y + a.height / 2 : cy }
  }, { ariaLabel, text })
  let p = await probe()
  if (!p) throw new Error(`滚轮里找不到：${ariaLabel} / ${text}`)
  const dy = p.activeY - p.y // 目标在上 -> 正值 -> 手指向下拖
  if (Math.abs(dy) > 4) {
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    const steps = 12
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(cx, cy + (dy * i) / steps)
      await page.waitForTimeout(22)
    }
    // 末尾微动一下把速度降到阈值以下，避免惯性把落点带过头
    await page.mouse.move(cx, cy + dy - 0.6)
    await page.waitForTimeout(30)
    await page.mouse.up()
    await page.waitForTimeout(700)
    p = await probe()
    if (!p) throw new Error(`滚轮里找不到：${ariaLabel} / ${text}`)
  }
  await page.mouse.click(cx, p.y)
  await page.waitForTimeout(700)
}

  const shot = async (name) => {
    await page.waitForTimeout(450)
    await page.screenshot({ path: path.join(SHOTS, `${name}.png`) })
  }

  const waitReady = async () => {
    await page.waitForFunction(() => window.__cdStore?.ready === true, null, { timeout: 20000 })
    await page.waitForFunction(() => document.querySelector('.event-card, .empty, .cl-sheet'))
  }
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('h1:has-text("倒数日")')
  await waitReady()
  await page.evaluate(async () => {
    const req = indexedDB.open('countdown_day')
    await new Promise((r) => { req.onsuccess = r })
    const db = req.result
    await new Promise((r) => {
      const tx = db.transaction('events', 'readwrite')
      tx.objectStore('events').clear()
      tx.oncomplete = r
    })
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await waitReady()

  // ── 0. 版本更新弹窗：隔版本弹出，关闭后同版本不再弹 ─────
  // 模拟老用户：上次看的是 1.0.1，当前 1.1.0 → 应弹
  await page.evaluate(() => localStorage.setItem('countdown-seen-changelog', '1.0.1'))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await waitReady()
  const clVisible = await page.locator('.cl-sheet').count()
  check('新版本首次打开弹出更新说明', clVisible === 1)
  if (clVisible) {
    const clInfo = await page.evaluate(() => ({
      ver: document.querySelector('.ver-badge')?.textContent.trim(),
      versions: [...document.querySelectorAll('.cl-version .cl-ver')].map((x) => x.textContent.trim()),
      dates: [...document.querySelectorAll('.cl-version .cl-date')].map((x) => x.textContent.trim()),
      items: document.querySelectorAll('.cl-items li').length,
      lead: document.querySelector('.cl-lead')?.textContent.trim(),
      lock: document.documentElement.style.overflow
    }))
    check('更新弹窗显示当前版本号', clInfo.ver === 'v' + APP_VERSION, clInfo.ver)
    check('更新弹窗含版本日期与条目', /^\d{4}-\d{2}-\d{2}$/.test(clInfo.dates[0]) && clInfo.items >= 1, JSON.stringify(clInfo.dates) + ` ${clInfo.items} 条`)
    check('更新弹窗锁定背景滚动', clInfo.lock === 'hidden')
    const clLayout = await page.evaluate(() => ({
      cards: document.querySelectorAll('.cl-version').length,
      moreInFooter: Boolean(document.querySelector('.cl-sheet .sheet-footer .cl-more')),
      titleInline: (() => {
        const h = document.querySelector('.cl-sheet .sheet-header h2')
        const b = document.querySelector('.cl-sheet .ver-badge')
        return h && b && Math.abs(h.getBoundingClientRect().top - b.getBoundingClientRect().top) < 12
      })()
    }))
    check('更新说明每个版本独立成卡片', clLayout.cards === Math.min(2, CHANGELOG.length) && clLayout.titleInline, JSON.stringify(clLayout))
    check('「查看更早版本」入口固定在底部', clLayout.moreInFooter)
    await shot('00-更新说明弹窗')
    await page.click('.cl-sheet .sheet-footer .btn.primary')
    await page.waitForSelector('.cl-sheet', { state: 'detached' })
    const seen = await page.evaluate(() => localStorage.getItem('countdown-seen-changelog'))
    check('关闭后记录已看版本', seen === APP_VERSION, String(seen))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitReady()
    await page.waitForTimeout(300)
    const again = await page.locator('.cl-sheet').count()
    check('同版本再次打开不再弹', again === 0)
  }
  // 首次安装（无记录）不弹
  await page.evaluate(() => localStorage.removeItem('countdown-seen-changelog'))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await waitReady()
  await page.waitForTimeout(300)
  const firstInstall = await page.locator('.cl-sheet').count()
  const marked = await page.evaluate(() => localStorage.getItem('countdown-seen-changelog'))
  check('首次安装不弹更新说明并标记当前版本', firstInstall === 0 && marked === APP_VERSION, `${firstInstall} / ${marked}`)

  // ── 0b. 首页筛选条吸顶 ─────────────────────────
  {
    const before = await page.evaluate(() => {
      const fs = document.querySelector('.filters-sticky')
      return { top: Math.round(fs.getBoundingClientRect().top), stuck: fs.classList.contains('is-stuck'), topbarH: Math.round(document.querySelector('.topbar').getBoundingClientRect().height) }
    })
    check('筛选条初始未吸顶', before.stuck === false && before.top > before.topbarH, JSON.stringify(before))
    // 先造几条数据让页面可滚动
    await page.evaluate(async () => {
      const req = indexedDB.open('countdown_day')
      await new Promise((r) => { req.onsuccess = r })
      const db = req.result
      const tx = db.transaction('events', 'readwrite')
      const os = tx.objectStore('events')
      for (let i = 0; i < 10; i++) {
        os.put({ id: 'sticky-' + i, title: '吸顶测试' + i, date: '2027-06-15', countMode: 'natural', category: 'life', createdAt: Date.now() + i, updatedAt: Date.now() + i })
      }
      await new Promise((r) => { tx.oncomplete = r })
    })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitReady()
    await page.waitForTimeout(400)
    await page.evaluate(() => window.scrollTo(0, 260))
    await page.waitForTimeout(350)
    const after = await page.evaluate(() => {
      const fs = document.querySelector('.filters-sticky')
      const tb = document.querySelector('.topbar').getBoundingClientRect()
      const top = fs.getBoundingClientRect().top
      return { top: +top.toFixed(2), tbBottom: +tb.bottom.toFixed(2), gap: +(top - tb.bottom).toFixed(2), stuck: fs.classList.contains('is-stuck'), shadow: getComputedStyle(fs).boxShadow !== 'none' }
    })
    check('滚动后筛选条吸顶并贴合标题栏（缝隙 < 0.6px）', after.stuck && Math.abs(after.gap) < 0.6 && after.shadow, JSON.stringify(after))
    await shot('01b-首页-筛选吸顶')
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(250)
    // 清掉造的数据，后续用例从干净状态开始
    await page.evaluate(async () => {
      const req = indexedDB.open('countdown_day')
      await new Promise((r) => { req.onsuccess = r })
      const db = req.result
      const tx = db.transaction('events', 'readwrite')
      const os = tx.objectStore('events')
      for (let i = 0; i < 10; i++) os.delete('sticky-' + i)
      await new Promise((r) => { tx.oncomplete = r })
    })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitReady()
    await page.waitForTimeout(300)
  }

  // ── 1. 弹层背景滚动穿透 ─────────────────────────
  await page.click('button[aria-label="新建倒数日"]')
  await page.waitForSelector('.editor-page')
  await page.waitForTimeout(400)
  const scrollLock = await page.evaluate(() => ({
    html: document.documentElement.style.overflow,
    body: document.body.style.overflow
  }))
  check('弹层打开时背景滚动已锁定', scrollLock.html === 'hidden' && scrollLock.body === 'hidden', JSON.stringify(scrollLock))

  // 尝试在遮罩上滚动，背景不应位移（滚轮 + 触摸拖动两种方式）
  const beforeY = await page.evaluate(() => window.scrollY)
  await page.mouse.move(20, 200)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(300)
  const afterWheel = await page.evaluate(() => window.scrollY)
  check('滚轮不会带动底层页面', beforeY === afterWheel, `${beforeY} -> ${afterWheel}`)

  const cdp = await context.newCDPSession(page)
  const dragAt = async (x, y, dy) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + dy * i }] })
      await page.waitForTimeout(16)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(350)
  }
  const topBox = await page.locator('.ed-top').boundingBox()
  await dragAt(topBox.x + 60, topBox.y + 10, 18)
  const afterTouchTop = await page.evaluate(() => window.scrollY)
  await dragAt(8, 300, 18)
  const afterTouchEdge = await page.evaluate(() => window.scrollY)
  check('手指拖动不会带动底层页面', afterTouchTop === beforeY && afterTouchEdge === beforeY, `top ${afterTouchTop} / edge ${afterTouchEdge}`)
  const lockState = await page.evaluate(() => ({
    pos: document.body.style.position,
    cls: document.body.classList.contains('sheet-open')
  }))
  check('弹层打开时 body 处于锁定态', lockState.pos === 'fixed' && lockState.cls, JSON.stringify(lockState))
  await shot('01-编辑页-自然日')

  // ── 2. 计数方式说明跟随所选模式 ─────────────────
  const hintText = async () => (await page.locator('.ed-body .field:has(.segment.three) .hint').textContent()).trim()
  await page.click('.ed-body .segment.three button:nth-child(1)')
  const h1 = await hintText()
  await page.click('.ed-body .segment.three button:nth-child(2)')
  const h2 = await hintText()
  await page.click('.ed-body .segment.three button:nth-child(3)')
  const h3 = await hintText()
  check('计数方式说明随模式变化', h1 !== h2 && h2 !== h3, `[自然日] ${h1.slice(0, 20)}… / [工作日] ${h2.slice(0, 20)}… / [两者] ${h3.slice(0, 20)}…`)
  await shot('02-编辑页-计数方式说明')

  // ── 2b. 弹层内 pill 轨道不得贴边/溢出（global .rail 的负边距只给首页用） ──
  const railCheck = await page.evaluate(() => {
    const body = document.querySelector('.ed-body')
    const bodyBox = body.getBoundingClientRect()
    const padL = parseFloat(getComputedStyle(body).paddingLeft)
    const rails = [...document.querySelectorAll('.ed-body .rail.wrap')]
    const bad = []
    for (const rail of rails) {
      const rb = rail.getBoundingClientRect()
      const first = rail.querySelector('.pill').getBoundingClientRect()
      const last = rail.querySelector('.pill:last-child').getBoundingClientRect()
      if (Math.abs(first.left - (bodyBox.left + padL)) > 1) bad.push(`first x=${first.left}`)
      if (Math.abs(rail.scrollWidth - rail.clientWidth) > 1) bad.push(`scroll ${rail.scrollWidth}/${rail.clientWidth}`)
      if (rb.right > bodyBox.right + 1) bad.push(`right ${rb.right}>${bodyBox.right}`)
      if (last.right > bodyBox.right - padL + 1) bad.push(`lastRight ${last.right}>${bodyBox.right - padL}`)
    }
    return { bad, bodyRight: bodyBox.right, padL }
  })
  check('弹层 pill 轨道与内容区左对齐、不溢出', railCheck.bad.length === 0, JSON.stringify(railCheck))

  // ── 3. 农历交互 ─────────────────────────────────
  await page.locator('.ed-body .segment.two button').nth(1).click()
  await page.waitForTimeout(400)
  const repeatLabels = await page.locator('.ed-body .field:has-text("重复") .pill').allTextContents()
  const repeatLabelsClean = repeatLabels.map((s) => s.trim())
  check('农历模式重复选项已精简', repeatLabelsClean.length === 2 && repeatLabelsClean.includes('每年农历'), JSON.stringify(repeatLabelsClean))
  // 农历改用底部滚轮选择器（不再是 <select>），交互与公历 date 输入一致
  const hasSelect = await page.locator('.ed-body select').count()
  check('农历不再使用原生 select 下拉', hasSelect === 0, `${hasSelect} 个 select`)
  await page.click('.ed-body .date-like')
  await page.waitForSelector('.wheel-panel')
  await page.waitForTimeout(300)
  const wheelInit = await page.evaluate(() => ({
    active: [...document.querySelectorAll('.wp-item.active')].map((x) => x.textContent.trim()),
    itemW: document.querySelector('.wp .wp-item').getBoundingClientRect().width,
    colW: document.querySelector('.wp').getBoundingClientRect().width,
    hasToolbar: Boolean(document.querySelector('.wheel-toolbar .wheel-btn.cancel') && document.querySelector('.wheel-toolbar .wheel-btn.done')),
    bodyLocked: document.body.style.position === 'fixed'
  }))
  check('农历滚轮默认定位五月十五', wheelInit.active.join('/') === '五月/十五', wheelInit.active.join('/'))
  check('滚轮项撑满列宽（文字不被裁切）', Math.abs(wheelInit.itemW - wheelInit.colW) < 1, `${wheelInit.itemW}/${wheelInit.colW}`)
  check('滚轮有取消/完成且锁定背景', wheelInit.hasToolbar && wheelInit.bodyLocked)
  await shot('02b-农历滚轮')
  await pickWheelItem(page, '农历月份', '八月')
  await pickWheelItem(page, '农历日期', '十五')
  const livePreview = (await page.locator('.ed-body .field:has(.date-like) .hint').textContent()).trim()
  check('滚轮滚动时实时预览换算日期', /^八月十五 → 公历 \d{4}年/.test(livePreview), livePreview)
  await page.click('.wheel-btn.done')
  await page.waitForSelector('.wheel-panel', { state: 'detached' })
  const pickedLabel = (await page.locator('.date-like-text').textContent()).trim()
  check('完成后触发框显示所选农历', pickedLabel === '八月十五', pickedLabel)
  const lunarHint = (await page.locator('.ed-body .field:has(.date-like) .hint').textContent()).trim()
  check('农历预览显示换算公历日期', /公历 \d{4}年/.test(lunarHint), lunarHint)
  const lunarHintBox = await page.evaluate(() => {
    const body = document.querySelector('.ed-body').getBoundingClientRect()
    const padL = parseFloat(getComputedStyle(document.querySelector('.ed-body')).paddingLeft)
    const hints = [...document.querySelectorAll('.ed-body .field:has(.date-like) .hint')]
    return hints.map((h) => ({ x: Math.round(h.getBoundingClientRect().left), expect: Math.round(body.left + padL), text: h.textContent.trim().slice(0, 18) }))
  })
  check('农历提示文字与内容区左对齐', lunarHintBox.every((h) => Math.abs(h.x - h.expect) <= 1), JSON.stringify(lunarHintBox))
  const repeatHint = (await page.locator('.ed-body .field:has-text("重复") .hint').textContent()).trim()
  check('农历重复说明已精简为一行', repeatHint.length <= 24, `${repeatHint} (${repeatHint.length} 字)`)
  await shot('03-编辑页-农历模式')

  // 闰月开关现在在滚轮里
  await page.click('.ed-body .date-like')
  await page.waitForSelector('.wheel-panel')
  await page.waitForTimeout(200)
  await page.locator('.wheel-panel .switch').click()
  await page.waitForTimeout(200)
  const leapOn = await page.locator('.wheel-panel .switch').evaluate((el) => el.classList.contains('on'))
  const leapPreview = (await page.locator('.ed-body .field:has(.date-like) .hint').textContent()).trim()
  check('闰月开关可切换并实时预览', leapOn && leapPreview.startsWith('闰八月十五'), leapPreview)
  await shot('04-弹层-农历闰月')
  await page.click('.wheel-btn.cancel')
  await page.waitForSelector('.wheel-panel', { state: 'detached' })
  const afterCancel = (await page.locator('.date-like-text').textContent()).trim()
  check('取消不改变已选农历', afterCancel === '八月十五', afterCancel)

  // ── 4. 详情页 + 编辑弹层底部按钮 ─────────────────
  await page.fill('.ed-body input[type="text"]', '中秋节')
  await page.click('.ed-body .segment.three button:nth-child(3)')
  await page.click('.ed-save')
  await page.waitForSelector('.event-card')

  // 点卡片先进全屏详情页（不再直接进编辑）
  await page.click('.event-card')
  await page.waitForSelector('.detail')
  await page.waitForTimeout(350)
  const detailInfo = await page.evaluate(() => ({
    title: document.querySelector('.detail h2')?.textContent.trim(),
    num: document.querySelector('.detail .n')?.textContent.trim(),
    rows: document.querySelectorAll('.detail .d-row').length,
    foot: [...document.querySelectorAll('.detail .d-foot .btn')].map((b) => b.textContent.trim()),
    hasSheet: !!document.querySelector('.editor-page'),
    lock: document.body.style.position
  }))
  check('点卡片打开全屏详情页（非编辑弹层）', detailInfo.title === '中秋节' && !detailInfo.hasSheet, JSON.stringify(detailInfo))
  check('详情页显示大数字与信息行', /^\d+$/.test(detailInfo.num) && detailInfo.rows >= 4, `${detailInfo.num} / ${detailInfo.rows} 行`)
  check('详情页底部有 归档 / 隐藏 / 删除', JSON.stringify(detailInfo.foot) === JSON.stringify(['归档', '隐藏', '删除']), JSON.stringify(detailInfo.foot))
  check('详情页锁定背景滚动', detailInfo.lock === 'fixed', detailInfo.lock)
  await shot('05-详情页')

  // 详情页点「编辑」才进编辑弹层
  await page.click('.detail .edit')
  await page.waitForSelector('.editor-page')
  await page.waitForTimeout(450)
  check('详情页点编辑进入整页编辑器', (await page.locator('.ed-title h2').textContent()) === '编辑倒数日')
  const editorInfo = await page.evaluate(() => {
    const page = document.querySelector('.editor-page')
    const body = document.querySelector('.ed-body')
    const r = page.getBoundingClientRect()
    return {
      full: Math.abs(r.width - innerWidth) <= 1 && Math.abs(r.height - innerHeight) <= 1 && Math.abs(r.left) <= 1 && Math.abs(r.top) <= 1,
      hasFooter: Boolean(document.querySelector('.sheet-footer, .editor-page > footer')),
      danger: [...document.querySelectorAll('.ed-danger-row .btn')].map((b) => b.textContent.trim()),
      overflowX: page.scrollWidth > page.clientWidth + 1,
      bodyScrollable: body.scrollHeight > body.clientHeight
    }
  })
  check('编辑器为整页全屏布局', editorInfo.full && !editorInfo.hasFooter, JSON.stringify(editorInfo))
  check('编辑页「更多操作」含 归档 / 隐藏 / 删除', JSON.stringify(editorInfo.danger) === JSON.stringify(['归档', '隐藏', '删除']), JSON.stringify(editorInfo.danger))
  check('编辑页无横向溢出', !editorInfo.overflowX)
  await shot('06-编辑页-编辑态')

  // 开关行不重叠
  const switchOk = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.ed-body .switch-row')]
    return rows.every((r) => {
      const text = r.querySelector('.switch-text').getBoundingClientRect()
      const sw = r.querySelector('.switch').getBoundingClientRect()
      return text.right <= sw.left + 1
    })
  })
  check('开关行文字与开关不重叠', switchOk)
  await page.evaluate(() => document.querySelector('.ed-body').scrollTo(0, 99999))
  await page.waitForTimeout(300)
  const taCheck = await page.evaluate(() => {
    const ta = document.querySelector('.ed-body textarea')
    const cs = getComputedStyle(ta)
    return { textAlign: cs.textAlign, verticalAlign: cs.verticalAlign, padding: cs.padding, resize: cs.resize }
  })
  check('备注框左上对齐且可拖拽调高', taCheck.textAlign === 'left' && taCheck.verticalAlign === 'top' && taCheck.resize === 'vertical', JSON.stringify(taCheck))
  await shot('07-编辑页-底部区域')

  // ── 4b. 图标与颜色选择 ───────────────────────────
  await page.evaluate(() => document.querySelector('.appearance')?.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(200)
  const appearanceBefore = await page.evaluate(() => getComputedStyle(document.querySelector('.appearance-icon')).backgroundColor)
  await page.click('.appearance')
  await page.waitForSelector('.picker-page')
  await page.waitForTimeout(300)
  const pickerInfo = await page.evaluate(() => ({
    groups: document.querySelectorAll('.picker-page .group').length,
    cells: document.querySelectorAll('.picker-page .cell').length,
    swatches: document.querySelectorAll('.picker-page .swatch').length,
    styleTabs: [...document.querySelectorAll('.picker-page .style-seg button')].map((b) => b.textContent.trim()),
    lock: document.body.style.position,
    firstRowLight: (() => {
      const sws = [...document.querySelectorAll('.picker-page .swatch')]
      const firstTop = Math.round(sws[0].getBoundingClientRect().top)
      const row = sws.filter((s) => Math.round(s.getBoundingClientRect().top) === firstTop)
      const lum = (el) => { const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(getComputedStyle(el).backgroundColor); return m ? 0.2126 * m[1] + 0.7152 * m[2] + 0.7172 * m[3] : -1 }
      return row.length === 9 && row.every((s) => lum(s) > 180)
    })()
  }))
  check('图标选择页有 线条/3D/彩色 三态切换', pickerInfo.styleTabs.join('/') === '线条/3D/彩色', pickerInfo.styleTabs.join('/'))
  check('图标选择页按分类展示且图标数量充足', pickerInfo.groups >= 5 && pickerInfo.cells >= 60, JSON.stringify(pickerInfo))
  check('图标选择页有 32 色调色板（浅色系在前）', pickerInfo.swatches === 32 && pickerInfo.firstRowLight, `${pickerInfo.swatches} 色 / 首行 ${pickerInfo.firstRowLight}`)
  check('图标选择页锁定背景滚动', pickerInfo.lock === 'fixed', pickerInfo.lock)
  const pickerHead = await page.evaluate(() => {
    const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { l: b.left, r: b.right, cx: b.left + b.width / 2 } }
    const t = r('.picker-page .title'), seg = r('.picker-page .style-seg')
    return { offset: Math.abs(t.cx - innerWidth / 2), gap: seg.l - t.r }
  })
  check('图标页标题居中且不与风格胶囊重叠', pickerHead.offset <= 1 && pickerHead.gap >= 8, JSON.stringify(pickerHead))
  await shot('08-图标选择页')
  // 搜索过滤
  await page.fill('.picker-page input[type="search"]', '飞机')
  await page.waitForTimeout(200)
  const searched = await page.locator('.picker-page .cell').count()
  check('图标搜索可过滤', searched >= 1 && searched < pickerInfo.cells, `${searched} 个`)
  await page.fill('.picker-page input[type="search"]', '')
  await page.click('.picker-page .cell:has-text("礼物")')
  await page.click('.picker-page .swatch[aria-label="紫"]')
  await page.waitForTimeout(150)
  await page.click('.picker-page .style-seg button:has-text("3D")')
  await page.waitForTimeout(200)
  const icons3d = await page.locator('.picker-page .icon-3d').count()
  check('切到 3D 后网格图标变为立体风格', icons3d >= 60, `${icons3d} 个 3D 图标`)
  await shot('08b-图标选择页-3D')
  await page.click('.picker-page .style-seg button:has-text("彩色")')
  await page.waitForTimeout(200)
  const iconsColor = await page.locator('.picker-page .icon-color').count()
  check('切到彩色后网格图标为多色风格', iconsColor >= 60, `${iconsColor} 个彩色图标`)
  await shot('08c-图标选择页-彩色')
  // 彩色模式预览圆片应为浅底（图标自带配色，不叠事件色）
  const previewLum = await page.evaluate(() => {
    const bg = getComputedStyle(document.querySelector('.picker-page .title-preview.color')).backgroundColor
    const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(bg)
    return m ? Math.round(0.2126 * m[1] + 0.7152 * m[2] + 0.7172 * m[3]) : -1
  })
  check('彩色模式预览圆片为浅底', previewLum > 180, `亮度 ${previewLum}`)
  await page.click('.picker-page .style-seg button:has-text("3D")')
  await page.waitForTimeout(150)
  await page.click('.picker-page .back')
  await page.waitForSelector('.picker-page', { state: 'detached' })
  await page.waitForTimeout(200)
  const appearanceAfter = await page.evaluate(() => ({
    bg: getComputedStyle(document.querySelector('.appearance-icon')).backgroundColor,
    is3d: Boolean(document.querySelector('.appearance-icon .icon-3d'))
  }))
  check('选图标/颜色后编辑页即时预览', appearanceAfter.bg !== appearanceBefore, `${appearanceBefore} -> ${appearanceAfter.bg}`)
  await shot('09-编辑-已选图标')

  // 保存 -> 回到详情页，图标颜色已更新
  await page.click('.ed-save')
  await page.waitForSelector('.editor-page', { state: 'detached' })
  await page.waitForSelector('.detail')
  await page.waitForTimeout(400)
  const detailAfter = await page.evaluate(() => ({
    bg: getComputedStyle(document.querySelector('.detail .d-icon')).backgroundColor,
    title: document.querySelector('.detail h2')?.textContent.trim(),
    is3d: Boolean(document.querySelector('.detail .d-icon .icon-3d'))
  }))
  check('保存后回到详情页且图标颜色 / 3D 风格已更新', detailAfter.bg === appearanceAfter.bg && detailAfter.is3d && detailAfter.title === '中秋节', JSON.stringify(detailAfter))
  await shot('10-详情页-已选图标')

  // 首页卡片上的图标也应是 3D
  await page.click('.detail .back')
  await page.waitForSelector('.detail', { state: 'detached' })
  await page.waitForTimeout(300)
  const card3d = await page.locator('.event-card .icon-3d').count()
  check('首页卡片图标跟随 3D 风格', card3d >= 1, `${card3d} 个`)
  await shot('10b-首页-3D图标')
  // 回到详情页，验证背景与保存图片
  await page.click('.event-card')
  await page.waitForSelector('.detail')
  await page.waitForTimeout(300)
  const heroBtns = await page.locator('.detail .hero-btn').allTextContents()
  check('详情页 Hero 有「更换背景 / 保存图片」', heroBtns.map((t) => t.trim()).join('/') === '更换背景/保存图片', JSON.stringify(heroBtns))

  // 更换背景：96 个渐变预设（32 色 × 柔和/鲜明/深邃），当前事件色组排最前
  await page.click('.detail .hero-btn:has-text("更换背景")')
  await page.waitForSelector('.bg-page')
  await page.waitForTimeout(350)
  const bgInfo = await page.evaluate(() => {
    const heads = [...document.querySelectorAll('.bg-page .sec h4')].map((h) => h.textContent.trim())
    return {
      groups: heads.filter((h) => h !== '自定义图片' && h !== '默认背景').length,
      cells: document.querySelectorAll('.bg-page .g-cell').length,
      hasDefault: heads[0] === '默认背景' && Boolean(document.querySelector('.bg-page .default-card')),
      defaultActive: document.querySelector('.bg-page .default-card')?.classList.contains('active') ?? false,
      hasCustom: heads.includes('自定义图片') && Boolean(document.querySelector('.bg-page .custom-btn')),
      lock: document.body.style.position,
      full: (() => { const r = document.querySelector('.bg-page').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight })()
    }
  })
  check('背景选择页全屏、含默认背景 + 自定义图片 + 32 色组 96 个渐变', bgInfo.hasDefault && bgInfo.hasCustom && bgInfo.groups === 32 && bgInfo.cells === 96 && bgInfo.full && bgInfo.lock === 'fixed', JSON.stringify(bgInfo))
  check('未设置背景时「默认背景」卡片高亮', bgInfo.defaultActive === true, `${bgInfo.defaultActive}`)
  await shot('10c-背景选择页')
  // 选第一组（当前事件色）的「鲜明」
  await page.click('.bg-page .g-grid >> nth=0 >> .g-cell >> nth=1')
  await page.waitForTimeout(700)
  const bgStored = await page.evaluate(() => window.__cdStore.events.find((e) => e.title === '中秋节')?.bg)
  check('选择渐变后立即写入事件', bgStored?.type === 'gradient' && /-vivid$/.test(bgStored.value), JSON.stringify(bgStored))
  await page.click('.bg-page .done')
  await page.waitForSelector('.bg-page', { state: 'detached' })
  await page.waitForTimeout(400)
  const heroAfter = await page.evaluate(() => {
    const hero = document.querySelector('.d-hero')
    return {
      bg: getComputedStyle(hero).backgroundImage,
      title: getComputedStyle(document.querySelector('.d-hero h2')).color,
      unit: getComputedStyle(document.querySelector('.d-number .u')).color,
      number: getComputedStyle(document.querySelector('.d-number .n')).color
    }
  })
  check('Hero 应用渐变背景且文字反白', /linear-gradient/.test(heroAfter.bg) && heroAfter.title === 'rgb(255, 255, 255)' && heroAfter.unit === 'rgba(255, 255, 255, 0.8)' && heroAfter.number === 'rgb(255, 255, 255)', JSON.stringify(heroAfter))
  await shot('10d-详情页-渐变背景')

  // 保存图片：Chromium 走 download 分支
  const dlPromise = page.waitForEvent('download', { timeout: 20000 }).catch(() => null)
  await page.click('.detail .hero-btn:has-text("保存图片")')
  const dl = await dlPromise
  const dlName = dl?.suggestedFilename()
  if (dl) await dl.saveAs(path.join(SHOTS, '_share-中秋节.png'))
  check('保存图片生成 PNG 下载', Boolean(dl) && dlName === '中秋节-倒数日.png', String(dlName))
  await page.waitForTimeout(600)

  // 继续隐藏 / 归档流程（此时仍在详情页）

  // ── 5. 隐藏 / 归档流程 ───────────────────────────
  // 隐藏：详情页点「隐藏」-> 二次确认弹窗 -> 确认 -> 首页消失 -> 「隐藏」pill 可查看 -> 取消隐藏 -> 自动回到全部
  await page.click('.detail .d-foot .btn:has-text("隐藏")')
  await page.waitForSelector('.cf-card')
  const hideConfirm = await page.evaluate(() => ({
    title: document.querySelector('.cf-title')?.textContent.trim(),
    btns: [...document.querySelectorAll('.cf-btn')].map((b) => b.textContent.trim())
  }))
  check('点「隐藏」先弹二次确认', hideConfirm.title === '隐藏这个倒数日？' && JSON.stringify(hideConfirm.btns) === JSON.stringify(['取消', '隐藏']), JSON.stringify(hideConfirm))
  await shot('11a-隐藏二次确认')
  // 先点取消，验证不执行
  await page.click('.cf-btn:has-text("取消")')
  await page.waitForSelector('.cf-card', { state: 'detached' })
  check('取消确认后仍在详情页', (await page.locator('.detail').count()) === 1)
  // 再点隐藏并确认
  await page.click('.detail .d-foot .btn:has-text("隐藏")')
  await page.waitForSelector('.cf-card')
  await page.click('.cf-btn:has-text("隐藏")')
  await page.waitForSelector('.detail', { state: 'detached' })
  await page.waitForTimeout(300)
  const afterHide = await page.evaluate(() => ({
    cards: document.querySelectorAll('.event-card').length,
    hiddenPill: [...document.querySelectorAll('.rail:first-of-type .pill')].find((p) => p.textContent.includes('隐藏'))?.textContent.trim()
  }))
  check('隐藏后从首页消失', afterHide.cards === 0, JSON.stringify(afterHide))
  check('首页有「隐藏」入口且计数正确', afterHide.hiddenPill === '隐藏 1', afterHide.hiddenPill)
  await page.click('.rail:first-of-type .pill:has-text("隐藏")')
  await page.waitForTimeout(300)
  check('隐藏列表可查看', (await page.locator('.event-card.hidden').count()) === 1)
  await shot('11-隐藏列表')
  await page.click('.event-card')
  await page.waitForSelector('.detail')
  await page.waitForTimeout(300)
  check('隐藏事件详情有「取消隐藏」', (await page.locator('.detail .d-foot .btn:has-text("取消隐藏")').count()) === 1)
  await page.click('.detail .d-foot .btn:has-text("取消隐藏")')
  await page.waitForSelector('.detail', { state: 'detached' })
  await page.waitForTimeout(400)
  const afterUnhide = await page.evaluate(() => ({
    cards: document.querySelectorAll('.event-card').length,
    active: [...document.querySelectorAll('.rail:first-of-type .pill.active')].map((p) => p.textContent.trim())
  }))
  check('取消隐藏后自动回到「全部」并恢复卡片', afterUnhide.cards === 1 && afterUnhide.active[0]?.startsWith('全部'), JSON.stringify(afterUnhide))

  // 归档：详情页归档 -> 首页消失 -> 归档列表 -> 取消归档
  await page.click('.event-card')
  await page.waitForSelector('.detail')
  await page.waitForTimeout(300)
  await page.click('.detail .d-foot .btn:has-text("归档")')
  await page.waitForSelector('.cf-card')
  check('点「归档」先弹二次确认', (await page.locator('.cf-title').textContent()).trim() === '归档这个倒数日？')
  await page.click('.cf-btn:has-text("归档")')
  await page.waitForSelector('.detail', { state: 'detached' })
  await page.waitForTimeout(300)
  check('归档后从首页消失', (await page.evaluate(() => document.querySelectorAll('.event-card').length)) === 0)
  await page.click('.rail:first-of-type .pill:has-text("归档")')
  await page.waitForTimeout(300)
  check('归档列表可查看', (await page.locator('.event-card.archived').count()) === 1)
  await shot('12-归档列表')
  await page.click('.event-card')
  await page.waitForSelector('.detail')
  await page.waitForTimeout(300)
  check('归档事件详情有「取消归档」', (await page.locator('.detail .d-foot .btn:has-text("取消归档")').count()) === 1)
  await page.click('.detail .d-foot .btn:has-text("取消归档")')
  await page.waitForSelector('.detail', { state: 'detached' })
  await page.waitForTimeout(400)
  const restored = await page.locator('.event-card').count()
  check('取消归档后回到列表', restored === 1, `卡片 ${restored}`)

  // ── 6/7. 日历网格布局（含 9 月、3-4 月） ────────
  await page.click('.tab:has-text("工作日")')
  await page.waitForSelector('.calendar .grid')
  await page.waitForTimeout(300)

  const gridCheck = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('.calendar .day')]
    const first = cells.slice(0, 7).map((c) => Math.round(c.getBoundingClientRect().width))
    const tops = new Set()
    const rows = {}
    for (const c of cells) {
      const t = Math.round(c.getBoundingClientRect().top)
      tops.add(t)
      rows[t] = (rows[t] || 0) + 1
    }
    const heights = cells.map((c) => Math.round(c.getBoundingClientRect().height))
    // 每格文字是否溢出格子
    const overflowing = cells.filter((c) => c.scrollWidth > c.clientWidth + 1).length
    return {
      cellCount: cells.length,
      colWidths: first,
      equalWidth: first.every((w) => Math.abs(w - first[0]) <= 1),
      rowCount: tops.size,
      perRow: Object.values(rows),
      equalHeight: heights.every((h) => Math.abs(h - heights[0]) <= 1),
      overflowing
    }
  })
  check('日历 42 格 / 6 行 × 7 列', gridCheck.cellCount === 42 && gridCheck.rowCount === 6, JSON.stringify(gridCheck.perRow))
  check('日历列宽一致', gridCheck.equalWidth, JSON.stringify(gridCheck.colWidths))
  check('日历行高一致', gridCheck.equalHeight)
  check('日历格内文字无溢出', gridCheck.overflowing === 0, `溢出 ${gridCheck.overflowing} 格`)
  await shot('09-日历-当前月')

  // ── 6a. 日历显示倒数日事件 + 点击写备注 ─────────────
  // 上面建的「中秋节」是农历八月十五 → 公历 2027-09-15，先导航到 2027 年 9 月
  const goMonth = async (ym) => {
    await page.click('button[aria-label="回到本月"]')
    await page.waitForTimeout(200)
    const shown = (await page.locator('.cal-title h2').textContent()).trim()
    const [ty, tm] = [Number(shown.slice(0, 4)), Number(shown.slice(5, -1))]
    const [yy, mm] = [Number(ym.slice(0, 4)), Number(ym.slice(5))]
    const diff = (yy - ty) * 12 + (mm - tm)
    for (let i = 0; i < diff; i++) await page.click('button[aria-label="下个月"]')
    for (let i = 0; i > diff; i--) await page.click('button[aria-label="上个月"]')
    await page.waitForTimeout(300)
  }
  const EVT_KEY = '2027-09-15'
  await goMonth('2027-09')
  const calEvt = await page.evaluate((key) => {
    const c = [...document.querySelectorAll('.calendar .day')].find((x) => x.getAttribute('aria-label')?.startsWith(key))
    const evt = c?.querySelector('.day-evt')
    return { found: Boolean(c), text: evt?.textContent.trim(), color: evt ? getComputedStyle(evt).color : '' }
  }, EVT_KEY)
  check('日历格子显示当天的倒数日事件', calEvt.found && calEvt.text === '中秋节', JSON.stringify(calEvt))
  await page.click(`.calendar .day[aria-label^="${EVT_KEY}"]`)
  await page.waitForSelector('.day-detail')
  await page.waitForTimeout(300)
  const ddEvents = await page.locator('.day-detail .dd-evt-title').allTextContents()
  check('日期详情卡列出当天事件', ddEvents.map((t) => t.trim()).join(',') === '中秋节', JSON.stringify(ddEvents))
  await page.fill('.dd-note input', '彩排提醒')
  await page.waitForTimeout(900) // 500ms 防抖
  const noteStored = await page.evaluate(() => window.__cdStore.dayNotes)
  const noteDot = await page.locator(`.calendar .day[aria-label^="${EVT_KEY}"] .day-note-dot`).count()
  check('日期备注自动保存并在格子上显示圆点', noteStored?.[EVT_KEY] === '彩排提醒' && noteDot === 1, JSON.stringify(noteStored))
  await shot('09a-日历-事件与备注')
  await page.click('.day-detail .dd-evt')
  await page.waitForSelector('.detail')
  await page.waitForTimeout(300)
  check('日历点事件可进入详情页', (await page.locator('.detail h2').textContent()) === '中秋节')
  await page.click('.detail .back')
  await page.waitForSelector('.detail', { state: 'detached' })
  await page.waitForTimeout(300)
  await page.click('button[aria-label="回到本月"]')
  await page.waitForTimeout(200)

  // ── 6b. 点击标题弹出年月选择器 ─────────────────
  const beforeTitle = (await page.locator('.cal-title h2').textContent()).trim()
  await page.click('.cal-title')
  await page.waitForSelector('.ym-picker')
  await page.waitForTimeout(200)
  const ymCount = await page.locator('.ym-picker .ym-month').count()
  check('点击年月标题弹出 12 个月份面板', ymCount === 12, `月份按钮 ${ymCount} 个`)
  await shot('09b-日历-年月选择器')
  const shownYear = Number((await page.locator('.ym-picker .ym-year').textContent()).replace(/\D/g, ''))
  await page.click('.ym-picker .ym-month:nth-child(4)') // 4月
  await page.waitForTimeout(300)
  const afterTitle = (await page.locator('.cal-title h2').textContent()).trim()
  const pickerGone = (await page.locator('.ym-picker').count()) === 0
  check('选择月份后跳转并关闭面板', afterTitle === `${shownYear}年4月` && pickerGone, `${beforeTitle} -> ${afterTitle}`)
  // 年份切换
  await page.click('.cal-title')
  await page.waitForSelector('.ym-picker')
  await page.click('.ym-picker button[aria-label="下一年"]')
  const y2 = Number((await page.locator('.ym-picker .ym-year').textContent()).replace(/\D/g, ''))
  check('年月面板可切换年份', y2 === shownYear + 1, `${shownYear} -> ${y2}`)
  await page.click('.cal-title') // 关闭
  await page.click('button[aria-label="回到本月"]')
  await page.waitForTimeout(200)

  // 遍历若干月份，检查布局稳定性（重点：9月、3月、4月）
  const targetMonths = ['2027-03', '2027-04', '2027-09']
  for (const ym of targetMonths) {
    // 先回到今天，再按月份差点击
    await page.click('button[aria-label="回到本月"]')
    await page.waitForTimeout(200)
    const shown = (await page.locator('.cal-title h2').textContent()).trim()
    const [ty, tm] = [Number(shown.slice(0, 4)), Number(shown.slice(5, -1))]
    const [yy, mm] = [Number(ym.slice(0, 4)), Number(ym.slice(5))]
    const diff = (yy - ty) * 12 + (mm - tm)
    for (let i = 0; i < diff; i++) await page.click('button[aria-label="下个月"]')
    for (let i = 0; i > diff; i--) await page.click('button[aria-label="上个月"]')
    await page.waitForTimeout(250)
    const r = await page.evaluate(() => {
      const cells = [...document.querySelectorAll('.calendar .day')]
      const rows = {}
      for (const c of cells) {
        const t = Math.round(c.getBoundingClientRect().top)
        rows[t] = (rows[t] || 0) + 1
      }
      const overflowing = cells.filter((c) => c.scrollWidth > c.clientWidth + 1).length
      const heights = cells.map((c) => Math.round(c.getBoundingClientRect().height))
      return {
        count: Object.values(rows).reduce((a, b) => a + b, 0),
        rows: Object.values(rows),
        overflow: overflowing,
        equalH: heights.every((h) => Math.abs(h - heights[0]) <= 1)
      }
    })
    check(`日历 ${ym} 布局正常`, r.rows.length === 6 && r.rows.every((n) => n === 7) && r.overflow === 0 && r.equalH, JSON.stringify(r))
    await shot(`10-日历-${ym}`)
  }

  // ── 8. 设置页：节假日各年状态 + 检查更新 ────────
  await page.click('.tab:has-text("设置")')
  await page.waitForSelector('.holiday-years')
  await page.waitForTimeout(300)
  const yearTags = await page.locator('.year-tag').allTextContents()
  const bundledYears = yearTags.filter((t) => t.includes('已内置')).map((t) => Number(t.slice(0, 4)))
  check('设置页显示 2023–2030 共 8 个年份状态', yearTags.length === 8, JSON.stringify(yearTags))
  check('2023–2027 法定数据已内置', [2023, 2024, 2025, 2026, 2027].every((y) => bundledYears.includes(y)), JSON.stringify(bundledYears))
  check('2028–2030 标记为待公布', [2028, 2029, 2030].every((y) => yearTags.some((t) => t.startsWith(String(y)) && t.includes('待国务院公布'))))
  await page.click('.refresh-btn')
  await page.waitForFunction(() => !document.querySelector('.refresh-btn')?.disabled)
  await page.waitForTimeout(500)
  const tagsAfter = await page.locator('.year-tag').allTextContents()
  check('「检查更新」可执行并刷新状态', tagsAfter.length === 8, JSON.stringify(tagsAfter))
  await shot('11-设置-节假日状态')

  // 设置页版本信息 + 更新日志入口
  await page.evaluate(() => document.querySelector('.content').scrollTo(0, 99999))
  await page.waitForTimeout(300)
  const verRow = (await page.locator('.row:has-text("更新于")').textContent()).replace(/\s+/g, ' ').trim()
  check('设置页显示版本号与更新日期', verRow.includes('v' + APP_VERSION) && /更新于 \d{4}-\d{2}-\d{2}/.test(verRow), verRow.slice(0, 60))
  await shot('12-设置-关于')
  const cacheRow = page.locator('.row:has-text("清理缓存并检查更新")')
  check('设置页有「清理缓存并检查更新」入口', (await cacheRow.count()) === 1)
  const cacheDesc = (await cacheRow.locator('.row-desc').textContent()).trim()
  check('清理缓存入口说明不删除倒数日数据', cacheDesc.includes('不会删除倒数日数据'), cacheDesc)
  await shot('12b-设置-清理缓存')

  // Excel 导入：坏文件必须被整批拒绝并逐条指出错误
  {
    const XLSX = await import('xlsx')
    const HEAD = ['标题', '日期', '重复', '分类', '计数方式', '顺延到工作日', '置顶', '备注', '农历月(闰月为负)', '农历日', '重复截止', '颜色(hex)', '图标key', '图标风格', '背景']
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      HEAD,
      ['', '2027-10-26', '不重复', '生活', '双模式', '否', '否'],
      ['坏日期', '2027-13-40', '不重复', '生活', '双模式', '否', '否']
    ]), '倒数日')
    const badPath = path.join(SHOTS, '_bad.xlsx')
    const { writeFileSync, unlinkSync } = await import('node:fs')
    writeFileSync(badPath, XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' }))
    await page.locator('.row:has-text("从 Excel 导入")').scrollIntoViewIfNeeded()
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('.row:has-text("从 Excel 导入")')])
    await chooser.setFiles(badPath)
    await page.waitForSelector('.import-err-card', { timeout: 10000 })
    await page.waitForTimeout(400)
    const errTitle = (await page.locator('.import-err-title').textContent()).trim()
    const errItems = (await page.locator('.import-err-list li').allTextContents()).map((x) => x.replace(/\s+/g, ' ').trim())
    check('Excel 坏文件被整批拒绝并显示错误面板', errTitle.includes('2 处问题') && errTitle.includes('已取消导入'), errTitle)
    check('Excel 校验错误精确到行号与字段', errItems.some((x) => x.includes('第 2 行') && x.includes('「标题」不能为空')) && errItems.some((x) => x.includes('第 3 行') && x.includes('「日期」2027-13-40 不是有效日期')), JSON.stringify(errItems))
    await shot('14-设置-Excel导入校验错误')
    await page.click('.import-err-actions .btn.primary')
    await page.waitForSelector('.import-err-card', { state: 'detached' })
    unlinkSync(badPath)
  }
  await page.click('.row:has-text("更新于")')
  await page.waitForSelector('.cl-sheet')
  await page.waitForTimeout(300)
  const clFromSettings = await page.evaluate(() => document.querySelectorAll('.cl-version').length)
  check('设置页可打开更新说明（默认显示最近 2 版）', clFromSettings === 2, `${clFromSettings} 版`)
  await page.click('.cl-sheet .cl-more')
  await page.waitForTimeout(300)
  const clExpanded = await page.evaluate(() => document.querySelectorAll('.cl-version').length)
  check('「查看更早版本」可展开全部', clExpanded === CHANGELOG.length, `${clExpanded} 版`)
  const collapseText = (await page.locator('.cl-sheet .cl-more').textContent()).trim()
  check('展开后按钮变为「收起」', collapseText.startsWith('收起'), collapseText)
  await shot('13-更新说明-全部版本')
  await page.click('.cl-sheet .cl-more')
  await page.waitForTimeout(300)
  const clCollapsed = await page.evaluate(() => document.querySelectorAll('.cl-version').length)
  check('「收起」后恢复为最近 2 版', clCollapsed === 2, `${clCollapsed} 版`)
  await page.click('.cl-sheet .sheet-header .icon-btn')
  await page.waitForSelector('.cl-sheet', { state: 'detached' })

  console.log('\n浏览器错误：', errors.length ? errors : '无')
  const failed = results.filter((r) => !r.ok)
  if (failed.length || errors.length) {
    console.error(`\n❌ ${failed.length} 项未通过`)
    process.exitCode = 1
  } else {
    console.log(`\n✅ 全部 ${results.length} 项通过`)
  }
} finally {
  await browser?.close()
}
