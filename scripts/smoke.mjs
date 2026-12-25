/**
 * 浏览器冒烟测试：启动 vite preview，用 Playwright 以 iPhone 视口跑完整流程并截图
 * 用法：node scripts/smoke.mjs
 */
import { chromium, devices } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SHOTS = path.join(ROOT, 'shots')
mkdirSync(SHOTS, { recursive: true })
const PORT = 4173
const BASE = `http://localhost:${PORT}/Countdown_Day/`

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url)
      if (r.ok) return
    } catch {
      /* 重试 */
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error('预览服务器未就绪')
}

const server = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: 'ignore',
  shell: process.platform === 'win32'
})
const errors = []
let browser
try {
  await waitForServer(BASE)
  browser = await chromium.launch()
  const context = await browser.newContext({ ...devices['iPhone 14'] })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  // 预期内的 404：未内置年份的在线兜底探测（国务院尚未公布次年安排）
  page.on('response', (r) => {
    if (r.status() === 404 && !/data\/workdays\/\d{4}\.json|holiday-cn/.test(r.url())) errors.push(`404: ${r.url()}`)
  })
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    // 浏览器自带的资源 404 日志已由 response 事件精确记录
    if (/Failed to load resource/.test(m.text())) return
    errors.push('console: ' + m.text())
  })

  const step = async (name, fn) => {
    await fn()
    await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: false })
    console.log(`✓ ${name}`)
  }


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

  await step('01-首页-空', async () => {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('h1:has-text("倒数日")')
    await page.waitForFunction(() => document.querySelector('.event-card, .empty'))
  })

  await step('02-新建弹层', async () => {
    await page.click('button[aria-label="新建倒数日"]')
    await page.waitForSelector('.editor-page')
    await page.waitForTimeout(500)
  })

  await step('03-填写表单', async () => {
    await page.fill('.ed-body input[type="text"]', '项目验收')
    // 公历日期用底部滚轮：打开后把年份拨到 2027、月份 3、日 15
    await page.click('.ed-body .date-like')
    await page.waitForSelector('.wheel-panel')
    await page.waitForTimeout(300)
    await pickWheelItem(page, '年份', '2027年')
    await pickWheelItem(page, '月份', '3月')
    await pickWheelItem(page, '日', '15日')
    await page.click('.wheel-btn.done')
    await page.waitForSelector('.wheel-panel', { state: 'detached' })
    await page.click('.ed-body .segment.three button:nth-child(2)') // 工作日
    await page.click('.ed-body .pill:has-text("工作")')
  })

  await step('04-保存后首页', async () => {
    await page.click('.ed-save')
    await page.waitForSelector('.event-card')
    await page.waitForTimeout(300)
  })

  await step('05-再建一条农历每年', async () => {
    await page.click('button[aria-label="新建倒数日"]')
    await page.fill('.ed-body input[type="text"]', '妈妈生日')
    await page.click('.ed-body .segment.two button:nth-child(2)') // 农历
    await page.click('.ed-body .date-like') // 打开农历滚轮
    await page.waitForSelector('.wheel-panel')
    await pickWheelItem(page, '农历月份', '八月')
    await pickWheelItem(page, '农历日期', '十五')
    await page.click('.wheel-btn.done')
    await page.waitForSelector('.wheel-panel', { state: 'detached' })
    await page.click('.ed-save')
    await page.waitForFunction(() => document.querySelectorAll('.event-card').length >= 2)
  })

  await step('06-筛选未来', async () => {
    await page.click('.pill:has-text("未来")')
    await page.waitForTimeout(200)
  })

  await step('07-工作日日历', async () => {
    await page.click('.tab:has-text("工作日")')
    await page.waitForSelector('.calendar')
    await page.waitForTimeout(200)
  })

  await step('08-日历选中有补班的月份', async () => {
    // 切到 2027 年 2 月（有春节补班）
    for (let i = 0; i < 2; i++) await page.click('button[aria-label="下个月"]')
    await page.waitForTimeout(200)
    // 点一个日期
    await page.click('.calendar .day.type-workday >> nth=0')
    await page.waitForTimeout(200)
  })

  await step('09-手动标记上班', async () => {
    await page.click('.dd-actions .btn:has-text("设为休息")')
    await page.waitForTimeout(300)
  })

  await step('10-设置页', async () => {
    await page.click('.tab:has-text("设置")')
    await page.waitForSelector('.settings')
    await page.waitForTimeout(200)
  })

  await step('11-深色模式', async () => {
    await page.click('button[aria-label="深色"]')
    await page.waitForTimeout(300)
  })

  await step('12-深色首页', async () => {
    await page.click('.tab:has-text("倒数")')
    await page.waitForTimeout(300)
  })

  // 验证 IndexedDB 中数据确实落地
  const dbCount = await page.evaluate(async () => {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('countdown_day')
      req.onsuccess = () => {
        const db = req.result
        const tx = db.transaction('events', 'readonly')
        const c = tx.objectStore('events').count()
        c.onsuccess = () => resolve(c.result)
        c.onerror = () => reject(c.error)
      }
      req.onerror = () => reject(req.error)
    })
  })
  console.log(`✓ IndexedDB events 条数: ${dbCount}`)
  if (dbCount < 2) throw new Error('数据未正确写入 IndexedDB')

  await step('13-深色日历', async () => {
    await page.click('.tab:has-text("工作日")')
    await page.waitForTimeout(300)
  })

  if (errors.length) {
    console.error('\n❌ 浏览器错误：')
    for (const e of errors) console.error('  ' + e)
    process.exitCode = 1
  } else {
    console.log('\n✅ 冒烟测试全部通过，无浏览器错误')
  }
} finally {
  await browser?.close()
  server.kill()
}
