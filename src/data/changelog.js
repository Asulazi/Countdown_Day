/**
 * 版本更新日志（单一数据源）
 *
 * - APP_VERSION 必须与 package.json 的 version 一致（由 scripts/check-version.mjs 校验）
 * - 新版本发布：在 CHANGELOG 头部加一条，同步升 package.json version
 * - App 首次打开新版本时弹出该版本的更新说明；用户关闭后同版本不再弹
 */
export const APP_VERSION = '1.1.1'

export const CHANGELOG = [
  {
    version: '1.1.1',
    date: '2026-12-24',
    highlights: ['弹窗打开时背景彻底不再滑动', '更新说明改为每版独立卡片'],
    items: [
      { type: 'fix', text: '修复 iOS 上弹窗打开后底下页面仍可被手指拖动的问题（改用固定 body 方案，关闭后精确恢复原滚动位置）' },
      { type: 'fix', text: '编辑弹层底部「归档 / 删除」分开居中，不再挤在左侧' },
      { type: 'changed', text: '更新说明：每个版本独立成卡片，展开更早版本后可一键收起（入口固定在底部）' }
    ]
  },
  {
    version: '1.1.0',
    date: '2026-12-24',
    highlights: ['新增版本更新说明弹窗，设置页显示版本与更新日期', '节假日覆盖 2023–2030，支持在线自动更新'],
    items: [
      { type: 'feat', text: '节假日数据覆盖 2023–2027（内置）+ 2028–2030（在线兜底），国务院一公布次年安排，打开 App 即自动拉取并缓存' },
      { type: 'feat', text: '设置页显示各年份数据状态，新增「检查更新」按钮' },
      { type: 'feat', text: '新增版本更新说明：升级后首次打开自动弹出，设置页「关于」可随时回看，并显示更新日期' },
      { type: 'feat', text: '节假日数据补充 2023、2024 年，启动时与在线兜底年份一起加载' },
      { type: 'feat', text: '工作日日历：点击年月标题可直接选年份和月份' },
      { type: 'fix', text: '修复新建/编辑弹层里「重复」「分类」选项贴边、超出的问题' },
      { type: 'fix', text: '修复农历提示文字贴边；农历重复说明精简为一行' },
      { type: 'fix', text: '备注输入框明确左上对齐，placeholder 不再看起来居中' }
    ]
  },
  {
    version: '1.0.1',
    date: '2026-12-24',
    highlights: ['弹层交互优化，新增归档入口'],
    items: [
      { type: 'feat', text: '新增归档：首页「归档」筛选可查看，编辑态可归档/取消归档' },
      { type: 'feat', text: '农历作为日期类型，支持闰月，实时预览换算公历日期' },
      { type: 'fix', text: '弹层打开时锁定背景滚动，不再穿透' },
      { type: 'fix', text: '计数方式说明文案随所选模式变化' },
      { type: 'fix', text: '日历网格列宽被长节日名撑爆导致整月错位' },
      { type: 'fix', text: '底部按钮拆为两行，开关行改为左文字右开关' }
    ]
  },
  {
    version: '1.0.0',
    date: '2026-12-24',
    highlights: ['首个版本'],
    items: [
      { type: 'feat', text: '自然日 + 工作日双模式倒数，工作日计算含法定节假日与调休补班' },
      { type: 'feat', text: '工作日日历：月历着色显示休/班/补班，可手动标记任意日期' },
      { type: 'feat', text: '公历/农历、重复规则、分类、置顶、筛选、排序、深色模式' },
      { type: 'feat', text: '纯本地 PWA：数据存 IndexedDB，添加到主屏幕后完全离线可用，JSON 备份导入导出' }
    ]
  }
]

export const TYPE_LABEL = { feat: '新增', fix: '修复', perf: '优化', changed: '调整', chore: '其他' }