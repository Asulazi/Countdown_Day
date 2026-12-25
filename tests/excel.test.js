import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import { buildRows, buildNoteRows, buildHelpRows, buildTemplateBlob, EVENT_HEADERS, validateWorkbook } from '../src/lib/excel.js'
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

/** 构造一个可解析的 workbook（内存，不碰 IndexedDB） */
function wbFrom(rows, noteRows) {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), '倒数日')
  if (noteRows) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(noteRows), '日历备注')
  return wb
}
const CATS = [
  { key: 'life', name: '生活' }, { key: 'work', name: '工作' },
  { key: 'family', name: '家庭' }, { key: 'study', name: '学习' }, { key: 'other', name: '其他' }
]
const V = (rows, noteRows) => validateWorkbook(wbFrom(rows, noteRows), { today: '2027-01-01', categories: CATS })

test('Excel 导入：合法数据解析为事件（含农历换算）', () => {
  const { events, errors } = V([
    EVENT_HEADERS,
    ['春节', '', '每年农历', '生活', '双模式', '否', '是', '过年啦', 1, 1, '', '#d9534f', 'firework', '彩色', ''],
    ['项目验收', '2027-10-25', '不重复', '工作', '工作日', '是', '否', '', '', '', '', '', 'briefcase', '3D', '']
  ])
  assert.deepEqual(errors, [])
  assert.equal(events.length, 2)
  assert.equal(events[0].date, '2027-02-06') // 2027 农历正月初一
  assert.equal(events[0].repeat, 'lunar-yearly')
  assert.equal(events[0].category, 'life')
  assert.equal(events[0].iconStyle, 'color')
  assert.equal(events[1].adjustToWorkday, true)
  assert.equal(events[1].iconStyle, '3d')
  assert.equal(events[1].iconStyle === 'line' ? null : events[1].iconStyle, '3d')
})

test('Excel 导入：空标题 / 非法日期 / 非法枚举 / 非法颜色 / 非法图标 都被拦下', () => {
  const { events, errors } = V([
    EVENT_HEADERS,
    ['', '2027-01-01'],                                      // 标题空
    ['A', '2027-13-45'],                                     // 日期非法
    ['B', '2027-01-01', '每天'],                             // 重复枚举非法
    ['C', '2027-01-01', '', '', '按月亮'],                    // 计数方式非法
    ['D', '2027-01-01', '', '', '', '也许'],                  // 是/否非法
    ['E', '2027-01-01', '', '不存在的分类'],                   // 分类不存在
    ['F', '2027-01-01', '', '', '', '', '', '', '', '', '', 'red'], // 颜色非法
    ['G', '2027-01-01', '', '', '', '', '', '', '', '', '', '', 'not-an-icon'], // 图标非法
    ['H', '2027-01-01', '', '', '', '', '', '', '', '', '', '', '', '赛博'],     // 图标风格非法
    ['I', '2027-01-02', '', '', '', '', '', '', '', '', '2027-02-30', '', '', '', ''] // 重复截止非法
  ])
  assert.equal(events.length, 0, '有错时不应产出任何事件')
  const joined = errors.join('\n')
  for (const frag of ['「标题」不能为空', '不是有效日期', '「重复」只能是', '「计数方式」只能是', '只能填 是 / 否', '「分类」不存在的分类 不存在', '「颜色」red 无效', '「图标key」not-an-icon 不存在', '「图标风格」只能是', '「重复截止」2027-02-30 不是有效日期']) {
    assert.ok(joined.includes(frag), `缺少错误提示：${frag}\n实际：\n${joined}`)
  }
  // 行号必须准确（Excel 行号 = 数组下标 + 1）
  assert.ok(errors.some((e) => e.startsWith('第 2 行')), '应指出第 2 行')
  assert.ok(errors.some((e) => e.startsWith('第 10 行')), '应指出第 10 行')
})

test('Excel 导入：农历月/日 填一半或不合法 会被拦下', () => {
  const r1 = V([EVENT_HEADERS, ['A', '2027-01-01', '', '', '', '', '', '', 13, 1]])
  assert.ok(r1.errors.some((e) => e.includes('「农历月」需为 1–12')), r1.errors.join('\n'))
  const r2 = V([EVENT_HEADERS, ['A', '', '', '', '', '', '', '', 8]])  // 只填月不填日，且日期空
  assert.ok(r2.errors.some((e) => e.includes('「农历日」需为 1–30')), r2.errors.join('\n'))
  const r3 = V([EVENT_HEADERS, ['A', '', '', '', '', '', '', '', -6, 30]])  // 闰六月三十：合法
  assert.deepEqual(r3.errors, [])
})

test('Excel 导入：表头缺列 / 顺序错乱 的处理', () => {
  // 缺「日期」列 → 直接拒绝，不能回退到列位置去读
  const noDate = V([['标题', '重复', '分类'], ['A', '不重复', '生活']])
  assert.equal(noDate.events.length, 0)
  assert.ok(noDate.errors[0].includes('表头缺少必填列：日期'), noDate.errors[0])

  // 缺「标题」列 → 直接拒绝
  const noTitle = V([['日期', '重复'], ['2027-01-01', '不重复']])
  assert.ok(noTitle.errors[0].includes('表头缺少必填列：标题'), noTitle.errors[0])

  // 列顺序打乱但仍完整 → 按表头名读，不能错位
  const shuffled = V([
    ['日期', '标题', '分类', '重复', '计数方式', '顺延到工作日', '置顶', '备注', '农历月(闰月为负)', '农历日', '重复截止', '颜色(hex)', '图标key', '图标风格', '背景'],
    ['2027-10-25', '顺序打乱', '生活', '不重复', '双模式', '否', '否', '', '', '', '', '', '', '', '']
  ])
  assert.deepEqual(shuffled.errors, [])
  assert.equal(shuffled.events[0].title, '顺序打乱')
  assert.equal(shuffled.events[0].date, '2027-10-25')
  assert.equal(shuffled.events[0].category, 'life')

  // 缺少选填列（只有必填 2 列）→ 允许导入，其余按默认值，只在 warnings 里提示
  const minimal = V([['标题', '日期'], ['只有两列', '2027-10-25']])
  assert.deepEqual(minimal.errors, [])
  assert.ok(minimal.warnings.length === 1 && minimal.warnings[0].includes('选填列'), minimal.warnings.join('\n'))
  assert.equal(minimal.events[0].repeat, 'none')
  assert.equal(minimal.events[0].countMode, 'both')
  assert.equal(minimal.events[0].category, 'other')
})

test('Excel 导入：日历备注 日期非法会被拦下，合法的能导入', () => {
  const { dayNotes, errors } = V(
    [EVENT_HEADERS, ['A', '2027-01-01']],
    [['日期', '备注'], ['2027-03-01', '补班'], ['bad-date', '坏日期'], ['2027-03-05', '']]
  )
  assert.ok(errors.some((e) => e.includes('「日历备注」第 3 行')), errors.join('\n'))
  assert.equal(dayNotes.length, 1)
  assert.equal(dayNotes[0].note, '补班')
})

test('Excel 导入：整行空白被跳过，不算错误', () => {
  const { events, errors } = V([EVENT_HEADERS, ['A', '2027-01-01'], ['', '', '', '', '', '', '', '', '', '', '', '', '', '', ''], ['B', '2027-01-02']])
  assert.deepEqual(errors, [])
  assert.equal(events.length, 2)
})

test('Excel 导入：找不到「倒数日」工作表 / 空表 报可读错误', () => {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['随便', '列']]), '别的表')
  const r = validateWorkbook(wb, { categories: CATS })
  assert.ok(r.errors[0].includes('表头缺少必填列'), r.errors[0])
  const empty = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(empty, XLSX.utils.aoa_to_sheet([]), '倒数日')
  const r2 = validateWorkbook(empty, { categories: CATS })
  assert.ok(r2.errors[0].includes('空的'), r2.errors[0])
})
