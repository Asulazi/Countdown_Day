/**
 * 从 holiday-cn（MIT，自动抓取国务院公告）同步法定节假日数据到 public/data/workdays/
 * 用法：npm run holidays -- 2026 2027        （不传参数则同步 [当前年, 当前年+1]）
 *      npm run holidays -- 2028 --insecure   （本机 TLS 被安全软件替换证书时使用）
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { normalizeHolidayData } from '../src/lib/workday.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'public', 'data', 'workdays')
const UPSTREAM = 'https://raw.githubusercontent.com/NateScarlet/holiday-cn/master'

const argv = process.argv.slice(2)
const insecure = argv.includes('--insecure')
const args = argv.filter((a) => !a.startsWith('--')).map(Number).filter((n) => Number.isInteger(n))
const now = new Date()
const years = args.length ? args : [now.getFullYear(), now.getFullYear() + 1]

await mkdir(OUT_DIR, { recursive: true })

let failed = 0
for (const year of years) {
  const url = `${UPSTREAM}/${year}.json`
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000), ...(insecure ? { dispatcher: undefined } : {}) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const raw = await res.json()
    const data = normalizeHolidayData(raw, year)
    if (Object.keys(data.days).length === 0) throw new Error('返回数据为空')
    const target = path.join(OUT_DIR, `${year}.json`)
    await writeFile(target, JSON.stringify(data, null, 2) + '\n', 'utf8')
    console.log(`✅ ${year}：${Object.keys(data.days).length} 条  ->  ${path.relative(ROOT, target)}`)
  } catch (err) {
    failed += 1
    const hint = /LEAF_SIGNATURE|CERT|SSL|TLS/i.test(err.cause?.code || err.message || '')
      ? '（证书校验失败：可设置 NODE_EXTRA_CA_CERTS 指向公司根证书，或加 --insecure 参数）'
      : ''
    console.error(`❌ ${year}：${err.cause?.code || err.message}${hint}`)
  }
}
process.exit(failed ? 1 : 0)
