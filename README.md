# 倒数日 Countdown_Day

一个纯本地的倒数日 PWA（iOS 添加到主屏幕当 App 用）。数据只存在设备 IndexedDB 中，不接后端、不上传、不需要账号。

**线上地址**：<https://asulazi.github.io/Countdown_Day/>

## 特色

- **自然日 + 工作日双模式倒数**：同一条记录同时显示"还有 81 天"和"还有 52 个工作日"
- **工作日计算含法定节假日与调休补班**：周末补班算上班，法定假日即使在工作日也算休息
- **工作日日历页**：月历上一眼看出哪天休、哪天补班，显示农历与节日；点击年月标题可直接选年月；可手动标记任意日期为上班/休息（优先级最高）；格子直接显示当天的倒数日事件，点击日期可写备注（格子上显示圆点），点事件可直达详情
- **节假日自动更新**：内置已公布年份 + 在线兜底，国务院一公布次年安排，App 打开即自动拉取并缓存，无需改代码
- **公历 / 农历**：农历可当日期类型选，支持闰月；预览实时显示换算后的公历日期与星期；农历日期用 iOS 风格底部滚轮选择
- **详情页**：首页点卡片进入全屏详情页，大数字 + 日期 / 重复 / 分类 / 备注，点「编辑」进编辑页
- **背景与分享图**：每个事件可单独设置详情页背景——36 个预设渐变（12 色 × 柔和 / 鲜明 / 深邃）或从相册选图（自动压缩到 1600px）；一键生成 1080×1440 分享图，iOS 弹原生分享面板，桌面直接下载
- **图标与颜色**：每个事件可自定义图标（6 类 69 个，支持「线条 / 3D」两种风格）与颜色（12 色），首页卡片、日历、详情页同步显示
- **整页编辑器**：新建 / 编辑为全屏页面，顶部「添加 / 保存」，归档 / 隐藏 / 删除收在表单末尾「更多操作」
- **归档 / 隐藏**：归档不计入统计；隐藏的事件首页不显示，通过首页「隐藏」入口查看与恢复
- **重复规则**：不重复 / 每年 / 每月 / 每周 / 每年（农历），支持截止日期
- 分类、置顶、筛选、排序、深色模式、JSON 导入导出备份

## 安装到 iPhone

1. 用 **Safari** 打开线上地址（不要用微信/Chrome 内置浏览器）
2. 点底部「分享」按钮 → 「添加到主屏幕」
3. 主屏幕出现「倒数日」图标，点开全屏运行，完全离线可用

> 必须添加到主屏幕：iOS 会清理 7 天未访问的网站数据，但主屏幕 PWA 不受此限制。

## 本地开发

```bash
npm install
npm run dev        # http://localhost:5173/Countdown_Day/
npm test           # 单元测试（日期 / 工作日 / 重复规则 / 农历）
npm run smoke      # Playwright 浏览器冒烟测试，截图输出到 shots/
npm run ui-check   # 界面回归检查（需先 npm run dev），截图到 shots/ui/
npm run build
```

## 发布更新

```bash
npm version patch     # 可选：升版本号
npm run deploy        # 构建并推到 gh-pages 分支
```

推完后手机上重开 App，Service Worker 检测到新版本会自动刷新。

### 版本更新说明（弹窗）

App 内置更新日志，版本号只有一个数据源：`src/data/changelog.js`（同时 `package.json` 的 `version` 必须与之一致，`npm test` / `npm run build` 前会自动校验，也可单独跑 `npm run version:check`）。

发新版本的步骤：

1. `package.json` 把 `version` 改成新版本号（如 `1.2.0`）
2. `src/data/changelog.js` 把 `APP_VERSION` 改成相同版本号，并在 `CHANGELOG` 数组**最前面**插入一条：

```js
{
  version: '1.2.0',
  date: '2027-01-10',
  highlights: ['一句话总结'],
  items: [
    { type: 'added', text: '新增了什么' },
    { type: 'fixed', text: '修复了什么' },
    { type: 'changed', text: '调整了什么' },
  ],
},
```

3. `npm run deploy`

用户侧表现：升级后**首次打开**自动弹出更新说明（同一版本只弹一次，首次安装不弹），之后可随时在 **设置页 →「关于」** 点开回看。设置页「关于」一行会显示当前版本号与更新日期。

> 提示：`APP_VERSION` 优先级更高。如果只改了 `package.json` 没改 changelog，构建前校验会直接报错提醒。

## 节假日数据：内置 + 在线自动兜底

法定节假日来自 [holiday-cn](https://github.com/NateScarlet/holiday-cn)（MIT，自动抓取国务院公告）。

App 启动时加载 **内置清单里的全部年份 ∪ 当前年 −1 ～ 当前年 +4**（2026 年打开就是 2023–2030），加载顺序：

1. **内置数据** `public/data/workdays/<年>.json`（随安装包，离线可用）
2. **IndexedDB 缓存**（之前在线拉取过的年份，离线可用）
3. **在线兜底**：从 jsdelivr CDN 拉 holiday-cn 最新数据，成功后写入 IndexedDB
4. 都拿不到 → 按"周一至周五上班"估算，日历页显示「节假日数据待更新」，设置页显示「待国务院公布」

**所以日常不需要手动维护。** 国务院一般每年 11–12 月公布次年安排，公布后：
- 手机打开 App → 自动在线拉取（每 24 小时探测一次，不重复请求）
- 或设置页 →「工作日规则」→「检查更新」立即刷新

只有想**把新数据打进安装包**（让未联网时也开箱即用）时才需要跑脚本：

```bash
npm run holidays              # 默认同步当前年 ~ +4，未公布的年份显示 ⏳ 并跳过
npm run holidays -- 2028      # 只同步指定年份
npm run deploy                # 发布到 GitHub Pages
```

脚本默认走 jsdelivr CDN。若公司网络对 `raw.githubusercontent.com` 做了证书替换，脚本已不受影响；需要强制 raw 地址时加 `--raw`。

## 数据备份

设置页 → 导出备份 / 导入备份（JSON）。事件、分类、手动标记、日期备注都在备份里；事件背景图片随事件一起导出（dataURL，文件会稍大）。重要数据建议定期导出一份到「文件」App。

## 工作日判定优先级

1. 用户手动覆盖（工作日页点击日期 → 设为上班 / 休息）
2. 法定节假日数据（含调休补班的周末）
3. 默认规则：周一至周五上班

计数口径：自然日 = `目标日 - 今天`；工作日 = `(今天, 目标日]` 区间内的工作日个数（目标日算、今天不算）。

## 技术栈

Vite 5 + Vue 3 + Dexie（IndexedDB）+ vite-plugin-pwa（Workbox）+ lunar-javascript。
与 [cost-soft](https://github.com/Asulazi/cost-soft)、[electronic_wardrobe](https://github.com/Asulazi/electronic_wardrobe) 同一套部署方式（GitHub Pages）。
