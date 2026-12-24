/**
 * 校验 package.json 的 version 与 src/data/changelog.js 的 APP_VERSION 一致
 * 用法：node scripts/check-version.mjs   （npm test / npm run build 前自动跑）
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'))
const src = await readFile(path.join(ROOT, 'src', 'data', 'changelog.js'), 'utf8')
const m = src.match(/export const APP_VERSION\s*=\s*['"]([^'"]+)['"]/)
const appVersion = m?.[1]

if (!appVersion) {
  console.error('❌ src/data/changelog.js 里找不到 APP_VERSION')
  process.exit(1)
}
if (pkg.version !== appVersion) {
  console.error(`❌ 版本号不一致：package.json = ${pkg.version}，changelog APP_VERSION = ${appVersion}`)
  process.exit(1)
}
// changelog 第一条也必须是当前版本
const first = src.match(/version:\s*['"]([^'"]+)['"]/)
if (first?.[1] !== appVersion) {
  console.error(`❌ changelog 第一条是 ${first?.[1]}，应为当前版本 ${appVersion}`)
  process.exit(1)
}
console.log(`✅ 版本一致：v${appVersion}`)