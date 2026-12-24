/**
 * 事件图标库（图标选择器数据源）
 *
 * 图标本身在 icons.js 的 ICON_PATHS 里，这里只负责分组与展示名。
 * 新增图标：先在 icons.js 加路径，再到这里分组登记。
 */
export const EVENT_ICON_GROUPS = [
  {
    name: '生活',
    icons: [
      { key: 'star', label: '星星' }, { key: 'heart', label: '爱心' }, { key: 'sparkles', label: '闪光' },
      { key: 'home', label: '家' }, { key: 'coffee', label: '咖啡' }, { key: 'cake', label: '蛋糕' },
      { key: 'utensils', label: '餐具' }, { key: 'armchair', label: '沙发' }, { key: 'key', label: '钥匙' },
      { key: 'camera', label: '相机' }, { key: 'image', label: '照片' }, { key: 'bell-ring', label: '铃铛' }
    ]
  },
  {
    name: '庆祝',
    icons: [
      { key: 'cake', label: '生日' }, { key: 'gift', label: '礼物' }, { key: 'balloon', label: '气球' },
      { key: 'wedding-arch', label: '婚礼' }, { key: 'ring', label: '戒指' }, { key: 'trophy', label: '奖杯' },
      { key: 'crown', label: '皇冠' }, { key: 'ticket', label: '门票' }, { key: 'music', label: '音乐' },
      { key: 'film', label: '电影' }, { key: 'gamepad', label: '游戏' }, { key: 'sunrise', label: '日出' }
    ]
  },
  {
    name: '出行',
    icons: [
      { key: 'plane', label: '飞机' }, { key: 'train', label: '火车' }, { key: 'car', label: '汽车' },
      { key: 'globe', label: '地球' }, { key: 'anchor', label: '锚' }, { key: 'rocket', label: '火箭' },
      { key: 'flag', label: '旗帜' }, { key: 'umbrella', label: '雨伞' }, { key: 'suitcase', label: '行李箱' }
    ]
  },
  {
    name: '工作 · 学习',
    icons: [
      { key: 'briefcase', label: '公文包' }, { key: 'briefcaseBusiness', label: '工作' }, { key: 'book', label: '书' },
      { key: 'graduation-cap', label: '毕业' }, { key: 'exam-paper', label: '试卷' }, { key: 'bulb', label: '灯泡' },
      { key: 'flask', label: '实验' }, { key: 'palette', label: '调色板' }, { key: 'handshake', label: '握手' },
      { key: 'shield-check', label: '盾牌' }, { key: 'edit', label: '笔' }, { key: 'clock', label: '时钟' }
    ]
  },
  {
    name: '健康 · 家庭',
    icons: [
      { key: 'heart-pulse', label: '心跳' }, { key: 'stethoscope', label: '听诊器' }, { key: 'pill', label: '药丸' },
      { key: 'syringe', label: '针筒' }, { key: 'tooth', label: '牙齿' }, { key: 'baby', label: '婴儿' },
      { key: 'baby-bottle', label: '奶瓶' }, { key: 'dog', label: '狗' }, { key: 'cat', label: '猫' },
      { key: 'paw-print', label: '爪印' }, { key: 'hand-heart', label: '关爱' }, { key: 'smile-plus', label: '笑脸' }
    ]
  },
  {
    name: '其他',
    icons: [
      { key: 'tag', label: '标签' }, { key: 'coins', label: '金币' }, { key: 'piggy-bank', label: '存钱罐' },
      { key: 'football', label: '足球' }, { key: 'basketball', label: '篮球' }, { key: 'dumbbell', label: '哑铃' },
      { key: 'scissors', label: '剪刀' }, { key: 'sun', label: '太阳' }, { key: 'moon-star', label: '月亮' },
      { key: 'zodiac', label: '星座' }, { key: 'volume-1', label: '音量' }, { key: 'calendar', label: '日历' }
    ]
  }
]

/** 颜色调色板（事件主题色） */
export const EVENT_COLORS = [
  { key: 'coral', value: '#e07a5f', name: '珊瑚' },
  { key: 'red', value: '#d9534f', name: '红' },
  { key: 'orange', value: '#e8963c', name: '橙' },
  { key: 'amber', value: '#d4a017', name: '金' },
  { key: 'green', value: '#6a994e', name: '绿' },
  { key: 'teal', value: '#3f9a8a', name: '青' },
  { key: 'blue', value: '#3d7ea6', name: '蓝' },
  { key: 'navy', value: '#3d5a80', name: '藏青' },
  { key: 'purple', value: '#8a6bbd', name: '紫' },
  { key: 'pink', value: '#c96f9a', name: '粉' },
  { key: 'brown', value: '#a0785a', name: '棕' },
  { key: 'gray', value: '#8d99ae', name: '灰' }
]

/** 事件展示用颜色：优先事件自带，其次分类色，最后兜底 */
export function resolveEventColor(event, category) {
  return event?.color || category?.color || '#8d99ae'
}

/** 事件展示用图标：优先事件自带，其次分类图标，最后 tag */
export function resolveEventIcon(event, category) {
  return event?.icon || category?.icon || 'tag'
}

/** 事件图标风格：'line' 线条 | '3d' 立体 */
export function resolveEventIconStyle(event) {
  return event?.iconStyle === '3d' ? '3d' : 'line'
}
