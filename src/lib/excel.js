/**
 * Excel 导入 / 导出 / 模板（SheetJS，纯前端本地生成与解析，不上传任何数据）
 *
 * 工作表：
 *   「倒数日」   事件列表
 *   「日历备注」 工作日日历的按日备注
 *   「字段说明」 每个字段的含义与可选值
 */
import * as XLSX from 'xlsx'
import { db } from '../db/index.js'
import { EVENT_ICON_GROUPS, EVENT_COLORS, ICON_STYLES } from '../data/eventIcons.js'
import { isValidDateKey, pad2 } from './date.js'
import { lunarToNextSolar } from './lunar.js'
import { gradientPresets } from './backgrounds.js'

export const EVENT_HEADERS = [
  '标题', '日期', '重复', '分类', '计数方式', '顺延到工作日', '置顶', '备注',
  '农历月(闰月为负)', '农历日', '重复截止', '颜色(hex)', '图标key', '图标风格', '背景'
]
export const NOTE_HEADERS = ['日期', '备注']

const REPEAT_LABELS = { none: '不重复', yearly: '每年', monthly: '每月', weekly: '每周', 'lunar-yearly': '每年农历' }
const COUNT_LABELS = { natural: '自然日', workday: '工作日', both: '双模式' }
const STYLE_LABELS = { line: '线条', '3d': '3D', color: '彩色' }

function invert(map) {
  const out = {}
  for (const [k, v] of Object.entries(map)) out[v] = k
  return out
}
const REPEAT_KEYS = invert(REPEAT_LABELS)
const COUNT_KEYS = invert(COUNT_LABELS)
const STYLE_KEYS = invert(STYLE_LABELS)

function iconLabelMap() {
  const map = {}
  for (const g of EVENT_ICON_GROUPS) for (const it of g.icons) if (!map[it.key]) map[it.key] = it.label
  return map
}
const ICON_LABELS = iconLabelMap()

function str(v) {
  if (v == null) return ''
  if (v instanceof Date) return `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}`
  return String(v).trim()
}

function yn(v) {
  return v ? '是' : '否'
}

/** 单元格可能是 Excel 序列号 / Date / 字符串，统一成 YYYY-MM-DD */
function cellDate(v) {
  if (v == null || v === '') return ''
  if (v instanceof Date && !Number.isNaN(v.getTime())) return str(v)
  const s = String(v).trim()
  if (!s) return ''
  if (isValidDateKey(s)) return s
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const d = XLSX.SSF.parse_date_code(v)
    if (d) return `${d.y}-${pad2(d.m)}-${pad2(d.d)}`
  }
  const m = /^(\d{4})[./年](\d{1,2})[./月](\d{1,2})日?$/.exec(s)
  if (m) return `${m[1]}-${pad2(Number(m[2]))}-${pad2(Number(m[3]))}`
  return s
}

/* ---------------- 导出 ---------------- */

export function buildRows(events, categories) {
  const catMap = {}
  for (const c of categories || []) if (c?.key) catMap[c.key] = c.name
  return (events || []).map((e) => [
    e.title || '',
    e.date || '',
    REPEAT_LABELS[e.repeat] || '不重复',
    catMap[e.category] || '其他',
    COUNT_LABELS[e.countMode] || '双模式',
    yn(e.adjustToWorkday),
    yn(e.pinned),
    e.note || '',
    e.lunarMonth ?? '',
    e.lunarDay ?? '',
    e.until || '',
    e.color || '',
    e.icon || '',
    e.iconStyle ? (STYLE_LABELS[e.iconStyle] || '线条') : '',
    e.bg?.type === 'gradient' ? e.bg.value : e.bg?.type === 'image' ? '(自定义图片)' : ''
  ])
}

export function buildNoteRows(dayNotes) {
  const map = Array.isArray(dayNotes)
    ? Object.fromEntries(dayNotes.map((n) => [n.date, n.note]))
    : (dayNotes || {})
  return Object.keys(map).filter((k) => map[k]).sort().map((k) => [k, map[k]])
}

/** 「字段说明」工作表 */
export function buildHelpRows() {
  const iconList = EVENT_ICON_GROUPS.map((g) => `${g.name}：${g.icons.map((i) => `${i.label}(${i.key})`).join('、')}`)
  const colorList = EVENT_COLORS.map((c) => `${c.name}(${c.value})`).join('、')
  const rows = [
    ['字段', '是否必填', '说明与可选值'],
    ['标题', '必填', '倒数日名称，不能为空'],
    ['日期', '必填', '公历日期，格式 YYYY-MM-DD（如 2027-03-15）。填了农历月/日时可留空，会自动换算'],
    ['重复', '选填', `可选值：${Object.values(REPEAT_LABELS).join(' / ')}（默认 不重复）`],
    ['分类', '选填', '填分类名称或 key（内置：生活 life / 工作 work / 家庭 family / 学习 study / 其他 other），需已存在'],
    ['计数方式', '选填', `可选值：${Object.values(COUNT_LABELS).join(' / ')}（默认 双模式）`],
    ['顺延到工作日', '选填', '是 / 否（默认 否）。目标日为休息日时顺延到下一个工作日'],
    ['置顶', '选填', '是 / 否（默认 否）'],
    ['备注', '选填', '自由文本'],
    ['农历月(闰月为负)', '选填', '1–12；闰月填负数，如闰六月填 -6。与「农历日」同时填写才生效'],
    ['农历日', '选填', '1–30（当月没有三十时自动取月末）'],
    ['重复截止', '选填', 'YYYY-MM-DD，重复到此日为止（含当天），留空表示一直重复'],
    ['颜色(hex)', '选填', `事件颜色，可用：${colorList}，也可填任意 #RRGGBB`],
    ['图标key', '选填', '图标 key（见下方图标清单），留空则使用分类图标'],
    ['图标风格', '选填', `可选值：${Object.values(STYLE_LABELS).join(' / ')}（默认 线条）`],
    ['背景', '选填', `详情页渐变背景 key，形如 #e07a5f-soft / #e07a5f-vivid / #e07a5f-deep（${EVENT_COLORS.length} 色 × 3 种），留空为默认`],
    [],
    ['【图标清单】', '', ''],
    ...iconList.map((t) => ['', '', t])
  ]
  return rows
}

function makeWorkbook(eventRows, noteRows) {
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([EVENT_HEADERS, ...eventRows])
  ws['!cols'] = [{ wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 9 }, { wch: 10 }, { wch: 12 }, { wch: 7 }, { wch: 26 }, { wch: 14 }, { wch: 8 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 9 }, { wch: 16 }]
  ws['!freeze'] = { xSplit: 0, ySplit: 1 }
  XLSX.utils.book_append_sheet(wb, ws, '倒数日')

  const ws2 = XLSX.utils.aoa_to_sheet([NOTE_HEADERS, ...(noteRows || [])])
  ws2['!cols'] = [{ wch: 14 }, { wch: 60 }]
  ws2['!freeze'] = { xSplit: 0, ySplit: 1 }
  XLSX.utils.book_append_sheet(wb, ws2, '日历备注')

  const ws3 = XLSX.utils.aoa_to_sheet(buildHelpRows())
  ws3['!cols'] = [{ wch: 18 }, { wch: 10 }, { wch: 100 }]
  XLSX.utils.book_append_sheet(wb, ws3, '字段说明')
  return wb
}

function toBlob(wb) {
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

/** 导出当前全部数据为 xlsx */
export async function exportToXlsx() {
  const [events, categories, dayNotes] = await Promise.all([
    db.events.toArray(),
    db.categories.toArray(),
    db.dayNotes.toArray()
  ])
  return toBlob(makeWorkbook(buildRows(events, categories), buildNoteRows(dayNotes)))
}

/** 空白导入模板（含一行示例） */
export function buildTemplateBlob(todayKey) {
  const sample = [['示例：项目验收', todayKey || '2027-03-15', '不重复', '工作', '工作日', '否', '否', '这里是备注', '', '', '', '#3d5a80', 'briefcase', '3D', '']]
  return toBlob(makeWorkbook(sample, []))
}

/* ---------------- 导入 ---------------- */

function parseBool(v, errors, rowNo, field, fallback = false) {
  const s = str(v).toLowerCase()
  if (!s) return fallback
  if (['是', 'y', 'yes', 'true', '1', '√', '✓'].includes(s)) return true
  if (['否', 'n', 'no', 'false', '0', '×'].includes(s)) return false
  errors.push(`第 ${rowNo} 行：「${field}」只能填 是 / 否`)
  return fallback
}

function parseEnum(v, table, errors, rowNo, field, fallback) {
  const s = str(v)
  if (!s) return fallback
  const hit = table[s] ?? table[s.toLowerCase()]
  if (hit) return hit
  errors.push(`第 ${rowNo} 行：「${field}」只能是 ${Object.keys(table).join(' / ')}`)
  return fallback
}

/**
 * 解析导入的 xlsx
 * @returns {{ events: object[], dayNotes: object[], errors: string[] }}
 */
/**
 * 纯校验（不碰数据库，便于单元测试）
 * @param {object} wb        XLSX.read 解析出的 workbook
 * @param {object} opt
 * @param {string} opt.today  今天（YYYY-MM-DD），农历换算的基准日
 * @param {Array}  opt.categories 已存在的分类 [{key,name}]
 * @returns {{ events: object[], dayNotes: object[], errors: string[] }}
 */
export function validateWorkbook(wb, { today = '', categories = [] } = {}) {
  const ws = wb.Sheets['倒数日'] || wb.Sheets[wb.SheetNames[0]]
  const errors = []
  const warnings = []
  const events = []
  const dayNotes = []

  const catByKey = {}
  const catByName = {}
  for (const c of categories || []) {
    if (c.key) catByKey[c.key] = c.key
    if (c.name) catByName[String(c.name).trim()] = c.key
  }
  const cats = categories || []
  const iconKeys = new Set(Object.keys(ICON_LABELS))
  const colorByName = {}
  for (const c of EVENT_COLORS) colorByName[c.name] = c.value
  const bgKeys = new Set(gradientPresets().map((g) => g.key))

  if (!ws) return { events, dayNotes, errors: ['Excel 里找不到「倒数日」工作表'], warnings: [] }

  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false })
  if (!aoa.length) return { events, dayNotes, errors: ['「倒数日」工作表是空的'], warnings: [] }

  // 表头映射（容忍顺序不同 / 多余空格）
  const head = aoa[0].map((h) => str(h).replace(/\s+/g, ''))
  // 必填列：缺了就直接拒绝，不再按列位置猜（否则数据会错位读进别的列）
  const REQUIRED = ['标题', '日期']
  const col = {}
  EVENT_HEADERS.forEach((h) => {
    const idx = head.indexOf(h.replace(/\s+/g, ''))
    if (idx >= 0) col[h] = idx
  })
  const missingRequired = REQUIRED.filter((h) => !(h in col))
  const missingHead = EVENT_HEADERS.filter((h) => !(h in col))
  if (missingRequired.length) {
    return {
      events: [],
      dayNotes: [],
      errors: [`表头缺少必填列：${missingRequired.join('、')}（请用「下载导入模板」里的表头，第一行需包含 ${EVENT_HEADERS.join(' / ')}）`],
      warnings: []
    }
  }
  if (missingHead.length) {
    warnings.push(`表头缺少选填列：${missingHead.join('、')}，这些字段将使用默认值`)
  }
  const get = (r, h) => (h in col ? r[col[h]] ?? '' : '')

  for (let i = 1; i < aoa.length; i += 1) {
    const r = aoa[i]
    const rowNo = i + 1
    if (!r || !r.some((x) => str(x) !== '')) continue // 整行空白跳过

    const before = errors.length
    const title = str(get(r, '标题'))
    if (!title) errors.push(`第 ${rowNo} 行：「标题」不能为空`)

    const repeat = parseEnum(get(r, '重复'), REPEAT_KEYS, errors, rowNo, '重复', 'none')
    const countMode = parseEnum(get(r, '计数方式'), COUNT_KEYS, errors, rowNo, '计数方式', 'both')
    const adjustToWorkday = parseBool(get(r, '顺延到工作日'), errors, rowNo, '顺延到工作日', false)
    const pinned = parseBool(get(r, '置顶'), errors, rowNo, '置顶', false)

    // 分类：名称或 key
    let category = 'other'
    const catRaw = str(get(r, '分类'))
    if (catRaw) {
      if (catByKey[catRaw]) category = catByKey[catRaw]
      else if (catByName[catRaw]) category = catByName[catRaw]
      else errors.push(`第 ${rowNo} 行：「分类」${catRaw} 不存在，可用：${cats.map((c) => c.name).join(' / ')}`)
    }

    // 农历
    let lunarMonth = null
    let lunarDay = null
    const lmRaw = str(get(r, '农历月(闰月为负)'))
    const ldRaw = str(get(r, '农历日'))
    if (lmRaw || ldRaw) {
      const lm = Number(lmRaw)
      const ld = Number(ldRaw)
      if (!lmRaw || !Number.isInteger(lm) || Math.abs(lm) < 1 || Math.abs(lm) > 12) {
        errors.push(`第 ${rowNo} 行：「农历月」需为 1–12（闰月为负，如 -6）`)
      } else if (!ldRaw || !Number.isInteger(ld) || ld < 1 || ld > 30) {
        errors.push(`第 ${rowNo} 行：「农历日」需为 1–30`)
      } else {
        lunarMonth = lm
        lunarDay = ld
      }
    }

    let date = cellDate(get(r, '日期'))
    if (lunarMonth && lunarDay) {
      const from = isValidDateKey(date) ? date : (isValidDateKey(today) ? today : new Date().toISOString().slice(0, 10))
      const solar = lunarToNextSolar(lunarMonth, lunarDay, from)
      if (!solar) errors.push(`第 ${rowNo} 行：农历 ${lunarMonth}月${lunarDay} 无法换算成公历日期`)
      else date = solar
    } else if (!isValidDateKey(date)) {
      errors.push(`第 ${rowNo} 行：「日期」${date || '(空)'} 不是有效日期，请用 YYYY-MM-DD`)
    }

    const untilRaw = cellDate(get(r, '重复截止'))
    if (untilRaw && !isValidDateKey(untilRaw)) errors.push(`第 ${rowNo} 行：「重复截止」${untilRaw} 不是有效日期`)

    // 颜色
    let color = null
    const colorRaw = str(get(r, '颜色(hex)'))
    if (colorRaw) {
      if (/^#[0-9a-f]{6}$/i.test(colorRaw)) color = colorRaw.toLowerCase()
      else if (colorByName[colorRaw]) color = colorByName[colorRaw]
      else errors.push(`第 ${rowNo} 行：「颜色」${colorRaw} 无效，请填 #RRGGBB 或颜色名`)
    }

    // 图标
    let icon = null
    const iconRaw = str(get(r, '图标key'))
    if (iconRaw) {
      if (iconKeys.has(iconRaw)) icon = iconRaw
      else errors.push(`第 ${rowNo} 行：「图标key」${iconRaw} 不存在，请查「字段说明」里的图标清单`)
    }

    const styleRaw = str(get(r, '图标风格'))
    let iconStyle = 'line'
    if (styleRaw) {
      const hit = STYLE_KEYS[styleRaw] ?? (ICON_STYLES.includes(styleRaw.toLowerCase()) ? styleRaw.toLowerCase() : null)
      if (hit) iconStyle = hit
      else errors.push(`第 ${rowNo} 行：「图标风格」只能是 线条 / 3D / 彩色`)
    }

    // 背景
    let bg = null
    const bgRaw = str(get(r, '背景'))
    if (bgRaw) {
      if (bgKeys.has(bgRaw)) bg = { type: 'gradient', value: bgRaw }
      else if (bgRaw !== '(自定义图片)') errors.push(`第 ${rowNo} 行：「背景」${bgRaw} 不是有效预设，形如 #e07a5f-soft`)
    }

    if (errors.length > before) continue // 这一行有错，先不收

    events.push({
      title,
      date,
      repeat,
      category,
      countMode,
      adjustToWorkday,
      pinned,
      note: str(get(r, '备注')),
      lunarMonth,
      lunarDay,
      until: untilRaw || null,
      color,
      icon,
      iconStyle: iconStyle === 'line' ? null : iconStyle,
      bg,
      archived: false,
      hidden: false,
      sort: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
  }

  // 日历备注
  const ws2 = wb.Sheets['日历备注']
  if (ws2) {
    const aoa2 = XLSX.utils.sheet_to_json(ws2, { header: 1, defval: '', raw: false })
    for (let i = 1; i < aoa2.length; i += 1) {
      const r = aoa2[i]
      if (!r || !r.some((x) => str(x) !== '')) continue
      const d = cellDate(r[0])
      const note = str(r[1])
      if (!isValidDateKey(d)) {
        errors.push(`「日历备注」第 ${i + 1} 行：日期 ${d || '(空)'} 无效`)
        continue
      }
      if (note) dayNotes.push({ date: d, note, updatedAt: Date.now() })
    }
  }

  return { events, dayNotes, errors: [...new Set(errors)], warnings }
}

/** 读 Excel + 取数据库分类 → 校验（给 UI 用） */
export async function parseImportXlsx(buffer, opts = {}) {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true })
  let categories = []
  try {
    categories = await db.categories.toArray()
  } catch {
    // 测试环境 / 数据库未就绪：按「无分类」校验
  }
  return validateWorkbook(wb, { ...opts, categories })
}
