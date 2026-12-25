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
      { key: 'camera', label: '相机' }, { key: 'image', label: '照片' }, { key: 'bell-ring', label: '铃铛' },
      { key: 'dish', label: '餐盘' }, { key: 'beer', label: '啤酒' }, { key: 'wine', label: '红酒' },
      { key: 'shopping-bag', label: '购物' }, { key: 'shirt', label: '衣服' }, { key: 'watch', label: '手表' }
    ]
  },
  {
    name: '庆祝 · 节日',
    icons: [
      { key: 'cake', label: '生日' }, { key: 'cake-birthday', label: '生日蛋糕' }, { key: 'gift', label: '礼物' },
      { key: 'gift-card', label: '礼券' }, { key: 'balloon', label: '气球' }, { key: 'party-popper', label: '礼炮' },
      { key: 'confetti', label: '彩纸' }, { key: 'champagne', label: '香槟' }, { key: 'ribbon', label: '丝带' },
      { key: 'wedding-arch', label: '婚礼' }, { key: 'rings-wedding', label: '婚戒' }, { key: 'ring', label: '戒指' },
      { key: 'bouquet', label: '花束' }, { key: 'trophy', label: '奖杯' }, { key: 'trophy-star', label: '冠军' },
      { key: 'crown', label: '皇冠' }, { key: 'medal', label: '奖牌' }, { key: 'firework', label: '烟花' },
      { key: 'chinese-lantern', label: '灯笼' }, { key: 'chinese-knot', label: '中国结' },
      { key: 'moon-cake', label: '月饼' }, { key: 'zongzi', label: '粽子' }, { key: 'red-envelope', label: '红包' }
    ]
  },
  {
    name: '出行 · 度假',
    icons: [
      { key: 'plane', label: '飞机' }, { key: 'train', label: '火车' }, { key: 'car', label: '汽车' },
      { key: 'bus', label: '巴士' }, { key: 'bike', label: '自行车' }, { key: 'ship', label: '轮船' },
      { key: 'globe', label: '地球' }, { key: 'earth-asia', label: '亚洲' }, { key: 'anchor', label: '锚' },
      { key: 'rocket', label: '火箭' }, { key: 'flag', label: '旗帜' }, { key: 'umbrella', label: '雨伞' },
      { key: 'suitcase', label: '行李箱' }, { key: 'hotel-bed', label: '酒店' }, { key: 'mountain', label: '登山' },
      { key: 'palm-tree', label: '海岛' }, { key: 'tent', label: '露营' }, { key: 'ticket', label: '门票' }
    ]
  },
  {
    name: '工作 · 学习',
    icons: [
      { key: 'briefcase', label: '公文包' }, { key: 'briefcaseBusiness', label: '工作' }, { key: 'book', label: '书' },
      { key: 'books', label: '书堆' }, { key: 'graduation-cap', label: '毕业' }, { key: 'school', label: '学校' },
      { key: 'exam-paper', label: '试卷' }, { key: 'clipboard-check', label: '清单' }, { key: 'certificate', label: '证书' },
      { key: 'bulb', label: '灯泡' }, { key: 'lightbulb-on', label: '灵感' }, { key: 'flask', label: '实验' },
      { key: 'palette', label: '调色板' }, { key: 'handshake', label: '握手' }, { key: 'shield-check', label: '盾牌' },
      { key: 'edit', label: '笔' }, { key: 'pencil-ruler', label: '设计' }, { key: 'clock', label: '时钟' },
      { key: 'alarm-clock', label: '闹钟' }, { key: 'hourglass', label: '沙漏' }, { key: 'target', label: '目标' },
      { key: 'laptop', label: '笔记本' }, { key: 'code', label: '代码' }, { key: 'presentation', label: '演示' },
      { key: 'calculator', label: '计算器' }, { key: 'building', label: '写字楼' }, { key: 'factory', label: '工厂' },
      { key: 'office-chair', label: '办公椅' }, { key: 'language', label: '外语' }, { key: 'puzzle', label: '拼图' }
    ]
  },
  {
    name: '财富',
    icons: [
      { key: 'coins', label: '金币' }, { key: 'piggy-bank', label: '存钱罐' }, { key: 'wallet', label: '钱包' },
      { key: 'credit-card', label: '银行卡' }, { key: 'banknote', label: '钞票' }, { key: 'chart-up', label: '涨' },
      { key: 'gem', label: '宝石' }, { key: 'shopping-cart', label: '购物车' }
    ]
  },
  {
    name: '健康 · 家庭',
    icons: [
      { key: 'heart-pulse', label: '心跳' }, { key: 'stethoscope', label: '听诊器' }, { key: 'pill', label: '药丸' },
      { key: 'syringe', label: '针筒' }, { key: 'bandage', label: '创可贴' }, { key: 'first-aid', label: '急救箱' },
      { key: 'brain', label: '大脑' }, { key: 'dna', label: '基因' }, { key: 'thermometer', label: '体温' },
      { key: 'tooth', label: '牙齿' }, { key: 'baby', label: '婴儿' }, { key: 'baby-bottle', label: '奶瓶' },
      { key: 'baby-carriage', label: '婴儿车' }, { key: 'dog', label: '狗' }, { key: 'cat', label: '猫' },
      { key: 'paw-print', label: '爪印' }, { key: 'hand-heart', label: '关爱' }, { key: 'smile-plus', label: '笑脸' }
    ]
  },
  {
    name: '运动',
    icons: [
      { key: 'football', label: '足球' }, { key: 'basketball', label: '篮球' }, { key: 'volleyball', label: '排球' },
      { key: 'pingpong', label: '乒乓球' }, { key: 'badminton', label: '羽毛球' }, { key: 'dumbbell', label: '哑铃' },
      { key: 'dumbbell-alt', label: '杠铃' }, { key: 'run', label: '跑步' }, { key: 'swim', label: '游泳' },
      { key: 'yoga', label: '瑜伽' }, { key: 'bike', label: '骑行' }
    ]
  },
  {
    name: '娱乐 · 媒体',
    icons: [
      { key: 'music', label: '音乐' }, { key: 'music-note', label: '音符' }, { key: 'guitar', label: '吉他' },
      { key: 'headphones', label: '耳机' }, { key: 'mic', label: '话筒' }, { key: 'film', label: '电影' },
      { key: 'movie-clapper', label: '场记板' }, { key: 'tv', label: '电视' }, { key: 'gamepad', label: '游戏' },
      { key: 'dice', label: '骰子' }, { key: 'chess', label: '棋' }, { key: 'popcorn', label: '爆米花' }
    ]
  },
  {
    name: '自然 · 其他',
    icons: [
      { key: 'sun', label: '太阳' }, { key: 'sunrise', label: '日出' }, { key: 'moon-star', label: '月亮' },
      { key: 'snowflake', label: '雪花' }, { key: 'leaf', label: '叶子' }, { key: 'sprout', label: '发芽' },
      { key: 'zodiac', label: '星座' }, { key: 'volume-1', label: '音量' }, { key: 'calendar', label: '日历' },
      { key: 'tag', label: '标签' }, { key: 'scissors', label: '剪刀' }
    ]
  }
]

/**
 * 颜色调色板（事件主题色）
 * 排列：浅色系在前（柔和、适合做背景），深色系按色环排列在后
 */
export const EVENT_COLORS = [
  /* ── 浅色系 ── */
  { key: 'pink-light', value: '#f5c1d3', name: '浅粉' },
  { key: 'rose-light', value: '#f8cdd9', name: '淡粉' },
  { key: 'red-light', value: '#f2a3a3', name: '浅红' },
  { key: 'orange-light', value: '#f6bd8a', name: '浅橙' },
  { key: 'yellow-light', value: '#f3d99a', name: '浅黄' },
  { key: 'sand', value: '#e9d3ae', name: '米黄' },
  { key: 'green-light', value: '#b9dba8', name: '浅绿' },
  { key: 'mint-light', value: '#b3e6d4', name: '浅薄荷' },
  { key: 'sky-light', value: '#93c4e9', name: '浅蓝' },
  { key: 'blue-light', value: '#aecdeb', name: '淡蓝' },
  { key: 'lavender-light', value: '#cdc2ee', name: '浅紫' },
  /* ── 深色系（按色环） ── */
  { key: 'coral', value: '#e07a5f', name: '珊瑚' },
  { key: 'red', value: '#d9534f', name: '红' },
  { key: 'rose', value: '#c94f7c', name: '玫红' },
  { key: 'pink', value: '#d98cb3', name: '粉' },
  { key: 'orange', value: '#e8963c', name: '橙' },
  { key: 'amber', value: '#d4a017', name: '金' },
  { key: 'yellow', value: '#c9b458', name: '黄' },
  { key: 'green', value: '#6a994e', name: '绿' },
  { key: 'olive', value: '#8b8b3a', name: '橄榄' },
  { key: 'mint', value: '#5bb899', name: '薄荷' },
  { key: 'teal', value: '#3f9a8a', name: '青' },
  { key: 'cyan', value: '#3aa6b9', name: '湖蓝' },
  { key: 'sky', value: '#5ba3d9', name: '天蓝' },
  { key: 'blue', value: '#3d7ea6', name: '蓝' },
  { key: 'navy', value: '#3d5a80', name: '藏青' },
  { key: 'indigo', value: '#4f5d9e', name: '靛蓝' },
  { key: 'purple', value: '#8a6bbd', name: '紫' },
  { key: 'lavender', value: '#a48fd4', name: '薰衣草' },
  { key: 'brown', value: '#a0785a', name: '棕' },
  { key: 'gray', value: '#8d99ae', name: '灰' },
  { key: 'slate', value: '#6c7a89', name: '石板灰' }
]

/** 事件展示用颜色：优先事件自带，其次分类色，最后兜底 */
export function resolveEventColor(event, category) {
  return event?.color || category?.color || '#8d99ae'
}

/** 事件展示用图标：优先事件自带，其次分类图标，最后 tag */
export function resolveEventIcon(event, category) {
  return event?.icon || category?.icon || 'tag'
}

/** 图标风格白名单 */
export const ICON_STYLES = ['line', '3d', 'color']

/** 事件图标风格：'line' 线条 | '3d' 立体 | 'color' 彩色（emoji 风） */
export function resolveEventIconStyle(event) {
  return ICON_STYLES.includes(event?.iconStyle) ? event.iconStyle : 'line'
}