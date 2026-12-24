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
    check('更新弹窗含版本日期与条目', /^\d{4}-\d{2}-\d{2}$/.test(clInfo.dates[0]) && clInfo.items >= 6, JSON.stringify(clInfo.dates) + ` ${clInfo.items} 条`)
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

  // ── 1. 弹层背景滚动穿透 ─────────────────────────
  await page.click('button[aria-label="新建倒数日"]')
  await page.waitForSelector('.sheet')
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
  const handleBox = await page.locator('.sheet-handle').boundingBox()
  await dragAt(handleBox.x + 20, handleBox.y + 2, 18)
  const afterTouchHandle = await page.evaluate(() => window.scrollY)
  const bdBox = await page.locator('.sheet-backdrop').boundingBox()
  await dragAt(bdBox.x + 60, bdBox.y + 30, 18)
  const afterTouchBackdrop = await page.evaluate(() => window.scrollY)
  check('手指拖动不会带动底层页面', afterTouchHandle === beforeY && afterTouchBackdrop === beforeY, `handle ${afterTouchHandle} / backdrop ${afterTouchBackdrop}`)
  const lockState = await page.evaluate(() => ({
    pos: document.body.style.position,
    cls: document.body.classList.contains('sheet-open')
  }))
  check('弹层打开时 body 处于锁定态', lockState.pos === 'fixed' && lockState.cls, JSON.stringify(lockState))
  await shot('01-弹层-自然日')

  // ── 2. 计数方式说明跟随所选模式 ─────────────────
  const hintText = async () => (await page.locator('.sheet .field:has(.segment.three) .hint').textContent()).trim()
  await page.click('.sheet .segment.three button:nth-child(1)')
  const h1 = await hintText()
  await page.click('.sheet .segment.three button:nth-child(2)')
  const h2 = await hintText()
  await page.click('.sheet .segment.three button:nth-child(3)')
  const h3 = await hintText()
  check('计数方式说明随模式变化', h1 !== h2 && h2 !== h3, `[自然日] ${h1.slice(0, 20)}… / [工作日] ${h2.slice(0, 20)}… / [两者] ${h3.slice(0, 20)}…`)
  await shot('02-弹层-计数方式说明')

  // ── 2b. 弹层内 pill 轨道不得贴边/溢出（global .rail 的负边距只给首页用） ──
  const railCheck = await page.evaluate(() => {
    const body = document.querySelector('.sheet-body')
    const bodyBox = body.getBoundingClientRect()
    const padL = parseFloat(getComputedStyle(body).paddingLeft)
    const rails = [...document.querySelectorAll('.sheet .rail.wrap')]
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
  await page.locator('.sheet .segment.two button').nth(1).click()
  await page.waitForTimeout(400)
  const repeatLabels = await page.locator('.sheet .field:has-text("重复") .pill').allTextContents()
  const repeatLabelsClean = repeatLabels.map((s) => s.trim())
  check('农历模式重复选项已精简', repeatLabelsClean.length === 2 && repeatLabelsClean.includes('每年农历'), JSON.stringify(repeatLabelsClean))
  await page.selectOption('.sheet select[aria-label="农历月份"]', '8')
  await page.selectOption('.sheet select[aria-label="农历日"]', '15')
  await page.waitForTimeout(300)
  const lunarHint = (await page.locator('.sheet .field:has(.lunar-picker) .hint').textContent()).trim()
  check('农历预览显示换算公历日期', /公历 \d{4}年/.test(lunarHint), lunarHint)
  const lunarHintBox = await page.evaluate(() => {
    const body = document.querySelector('.sheet-body').getBoundingClientRect()
    const padL = parseFloat(getComputedStyle(document.querySelector('.sheet-body')).paddingLeft)
    const hints = [...document.querySelectorAll('.sheet .field:has(.lunar-picker) .hint')]
    return hints.map((h) => ({ x: Math.round(h.getBoundingClientRect().left), expect: Math.round(body.left + padL), text: h.textContent.trim().slice(0, 18) }))
  })
  check('农历提示文字与内容区左对齐', lunarHintBox.every((h) => Math.abs(h.x - h.expect) <= 1), JSON.stringify(lunarHintBox))
  const repeatHint = (await page.locator('.sheet .field:has-text("重复") .hint').textContent()).trim()
  check('农历重复说明已精简为一行', repeatHint.length <= 20, repeatHint)
  await shot('03-弹层-农历模式')

  // 闰月开关
  await page.locator('.sheet .leap-btn').click()
  await page.waitForTimeout(400)
  const leapOn = await page.evaluate(() => document.querySelector('.sheet .leap-btn').classList.contains('on'))
  check('闰月开关可切换', leapOn)
  await shot('04-弹层-农历闰月')
  await page.locator('.sheet .leap-btn').click()

  // ── 4. 底部按钮布局 ─────────────────────────────
  await page.fill('.sheet input[type="text"]', '中秋节')
  await page.click('.sheet .segment.three button:nth-child(3)')
  await page.click('.sheet-footer .btn.primary')
  await page.waitForSelector('.event-card')
  await page.click('.event-card')
  await page.waitForSelector('.sheet')
  await page.waitForTimeout(450)
  const footerBoxes = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('.sheet-footer .btn')]
    return btns.map((b) => ({ t: b.textContent.trim(), r: Math.round(b.getBoundingClientRect().top), w: Math.round(b.getBoundingClientRect().width) }))
  })
  const rows = new Set(footerBoxes.map((b) => b.r))
  check('底部按钮分两行排列', rows.size === 2, JSON.stringify(footerBoxes))
  const overflow = await page.evaluate(() => {
    const f = document.querySelector('.sheet-footer')
    const s = document.querySelector('.sheet')
    return f.scrollWidth > s.clientWidth + 1
  })
  check('底部按钮无横向溢出', !overflow)
  await shot('05-弹层-编辑态底部按钮')

  // 开关行不重叠
  const switchOk = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.sheet .switch-row')]
    return rows.every((r) => {
      const text = r.querySelector('.switch-text').getBoundingClientRect()
      const sw = r.querySelector('.switch').getBoundingClientRect()
      return text.right <= sw.left + 1
    })
  })
  check('开关行文字与开关不重叠', switchOk)
  await page.evaluate(() => document.querySelector('.sheet-body').scrollTo(0, 99999))
  await page.waitForTimeout(300)
  const taCheck = await page.evaluate(() => {
    const ta = document.querySelector('.sheet textarea')
    const cs = getComputedStyle(ta)
    return { textAlign: cs.textAlign, verticalAlign: cs.verticalAlign, padding: cs.padding, resize: cs.resize }
  })
  check('备注框左上对齐且可拖拽调高', taCheck.textAlign === 'left' && taCheck.verticalAlign === 'top' && taCheck.resize === 'vertical', JSON.stringify(taCheck))
  await shot('06-弹层-底部区域')

  // ── 5. 归档流程 ─────────────────────────────────
  // 底部危险操作：归档 / 删除 应分开各占一半并居中，不再挤在左侧
  const dangerLayout = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('.sheet-footer .footer-danger .btn')]
    if (btns.length !== 2) return { n: btns.length }
    const [a, b] = btns.map((x) => x.getBoundingClientRect())
    const footer = document.querySelector('.sheet-footer').getBoundingClientRect()
    return {
      n: btns.length,
      halfEach: Math.abs(a.width - b.width) < 2,
      spread: b.left - a.right >= 11,
      centered: (() => {
        const r = document.createRange()
        r.selectNodeContents(btns[0])
        const t = r.getBoundingClientRect()
        return Math.abs((t.left + t.right) / 2 - (a.left + a.right) / 2) < 4
      })(),
      inside: a.left >= footer.left && b.right <= footer.right + 1
    }
  })
  check('底部「归档 / 删除」分开居中', dangerLayout.n === 2 && dangerLayout.halfEach && dangerLayout.spread && dangerLayout.centered && dangerLayout.inside, JSON.stringify(dangerLayout))
  await shot('04b-编辑-底部按钮')
  await page.click('.sheet-footer .btn:has-text("归档")')
  await page.waitForSelector('.sheet', { state: 'detached' })
  await page.waitForTimeout(300)
  const archivedCount = await page.evaluate(() => document.querySelectorAll('.event-card').length)
  check('归档后从首页消失', archivedCount === 0, `剩余卡片 ${archivedCount}`)
  await page.click('.pill:has-text("归档")')
  await page.waitForTimeout(300)
  const archivedCards = await page.locator('.event-card.archived').count()
  check('归档列表可查看', archivedCards === 1, `卡片 ${archivedCards}`)
  await shot('07-归档列表')

  await page.click('.event-card')
  await page.waitForSelector('.sheet')
  await page.waitForTimeout(400)
  const hasUnarchive = await page.locator('.sheet-footer .btn:has-text("取消归档")').count()
  check('归档事件有「取消归档」按钮', hasUnarchive === 1)
  await shot('08-归档编辑态')
  await page.click('.sheet-footer .btn:has-text("取消归档")')
  await page.waitForSelector('.sheet', { state: 'detached' })
  await page.waitForTimeout(300)
  await page.click('.pill:has-text("全部")')
  await page.waitForTimeout(300)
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
