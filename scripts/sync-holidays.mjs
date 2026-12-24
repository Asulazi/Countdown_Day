/**
 * 从 holiday-cn（MIT，自动抓取国务院公告）同步法定节假日数据到 public/data/workdays/
 *
 * 用法：npm run holidays                    不传参数 = 同步 [当前年, 当前年+4] 共 5 年
 *      npm run holidays -- 2026 2027        指定年份
 *
 * 说明：
 * - 国务院一般当年 11-12 月才公布次年安排，未公布的年份会 404，这是正常的，不是报错；
 *   这类年份 App 运行时会自动走「在线兜底」（src/lib/holidays.js），
 *   数据一公布，手机打开 App 或在设置页点「检查更新」即可自动拉取。
 * - 默认走 jsdelivr CDN；raw.githubusercontent.com 在部分网络下证书被替换会失败，
 *   可用 --raw 切回 raw 地址。
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { normalizeHolidayData } from '../src/lib/workday.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'public', 'data', 'workdays')
const CDN = 'https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master'
const RAW = 'https://raw.githubusercontent.com/NateScarlet/holiday-cn/master'

const argv = process.argv.slice(2)
const UPSTREAM = argv.includes('--raw') ? RAW : CDN
const args = argv.filter((a) => !a.startsWith('--')).map(Number).filter((n) => Number.isInteger(n))
const now = new Date()
// 默认：当前年 ~ 当前年 +4，共 5 年
const years = args.length ? args : Array.from({ length: 5 }, (_, i) => now.getFullYear() + i)

await mkdir(OUT_DIR, { recursive: true })

let okCount = 0
let pendingCount = 0
const okYears = new Set()
for (const year of years) {
  const url = `${UPSTREAM}/${year}.json`
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
    if (res.status === 404) {
      pendingCount += 1
      console.log(`⏳ ${year}：国务院尚未公布（404），App 内会自动在线兜底，无需手动处理`)
      continue
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const raw = await res.json()
    const data = normalizeHolidayData(raw, year)
    if (Object.keys(data.days).length === 0) throw new Error('返回数据为空')
    const target = path.join(OUT_DIR, `${year}.json`)
    await writeFile(target, JSON.stringify(data, null, 2) + '\n', 'utf8')
    okCount += 1
    okYears.add(year)
    console.log(`✅ ${year}：${Object.keys(data.days).length} 条  ->  ${path.relative(ROOT, target)}`)
  } catch (err) {
    console.error(`❌ ${year}：${err.cause?.code || err.message}`)
  }
}
// 更新年份清单：App 运行时先读清单，清单内年份才请求本地 JSON，避免对未公布年份发无谓请求
const manifestPath = path.join(OUT_DIR, 'years.json')
let yearsInDir = []
try {
  const prev = JSON.parse(await readFile(manifestPath, 'utf8'))
  yearsInDir = Array.isArray(prev?.years) ? prev.years.map(Number) : []
} catch { /* 首次生成 */ }
for (const y of years) if (okYears.has(y) && !yearsInDir.includes(y)) yearsInDir.push(y)
yearsInDir = [...new Set(yearsInDir)].sort((a, b) => a - b)
await writeFile(manifestPath, JSON.stringify({ years: yearsInDir }, null, 2) + '\n', 'utf8')
console.log(`\n完成：${okCount} 年已写入，${pendingCount} 年待公布；清单 years.json = [${yearsInDir.join(', ')}]`)
