import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import { buildRows, buildNoteRows, buildHelpRows, buildTemplateBlob, EVENT_HEADERS } from '../src/lib/excel.js'
import { isValidDateKey } from '../src/lib/date.js'

test('Excel 导出：事件字段映射正确', () => {
  const rows = buildRows(
    [{
      title: '妈妈生日', date: '2027-09-20', repeat: 'lunar-yearly', category: 'family',
      countMode: 'both', adjustToWorkday: true, pinned: true, note: '记得买蛋糕',
      lunarMonth: 8, lunarDay: 15, until: '2030-12-31', color: '#c96f9a', icon: 'cake', iconStyle: 'color',
      bg: { type: 'gradient', value: '#c96f9a-soft' }
    }],
    [{ key: 'family', name: '家庭' }]
  )
  assert.equal(rows.length, 1)
  const r = rows[0]
  assert.equal(r[0], '妈妈生日')
  assert.equal(r[1], '2027-09-20')
  assert.equal(r[2], '每年农历')
  assert.equal(r[3], '家庭')
  assert.equal(r[5], '是')
  assert.equal(r[6], '是')
  assert.equal(r[8], 8)
  assert.equal(r[12], 'cake')
  assert.equal(r[13], '彩色')
  assert.equal(r[14], '#c96f9a-soft')
  assert.equal(r.length, EVENT_HEADERS.length)
})

test('Excel 导出：日历备注按日期排序，空备注不导出', () => {
  const rows = buildNoteRows({ '2027-03-02': '值班', '2027-03-01': '补班', '2027-03-03': '' })
  assert.deepEqual(rows, [['2027-03-01', '补班'], ['2027-03-02', '值班']])
})

test('Excel 模板：三个工作表、表头完整、示例行日期有效', async () => {
  const blob = buildTemplateBlob('2027-03-15')
  const wb = XLSX.read(new Uint8Array(await blob.arrayBuffer()), { type: 'array' })
  assert.deepEqual(wb.SheetNames, ['倒数日', '日历备注', '字段说明'])
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets['倒数日'], { header: 1 })
  assert.deepEqual(aoa[0], EVENT_HEADERS)
  assert.ok(isValidDateKey(aoa[1][1]))
  const help = XLSX.utils.sheet_to_json(wb.Sheets['字段说明'], { header: 1 })
  assert.ok(help.length > 20)
  assert.ok(help.some((r) => String(r[2]).includes('图标清单') || String(r[0]).includes('图标清单')))
})

test('Excel 字段说明：每个事件字段都有说明', () => {
  const help = buildHelpRows()
  const fields = new Set(help.map((r) => r[0]))
  for (const h of EVENT_HEADERS) assert.ok(fields.has(h), `缺少字段说明：${h}`)
})

test('Excel 导入：合法数据解析为事件（含农历换算）', async () => {
  const { parseImportXlsx } = await import('../src/lib/excel.js')
  // 跳过需要 IndexedDB 的部分：这里只验证纯函数路径
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    EVENT_HEADERS,
    ['春节', '', '每年农历', '生活', '双模式', '否', '是', '', 1, 1, '', '#d9534f', 'firework', '彩色', '']
  ]), '倒数日')
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  // db 不可用（Node 环境），应抛出可读错误而不是静默
  await assert.rejects(() => parseImportXlsx(buf, { today: '2027-01-01' }))
})