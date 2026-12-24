# 倒数日 Countdown_Day

一个纯本地的倒数日 PWA（iOS 添加到主屏幕当 App 用）。数据只存在设备 IndexedDB 中，不接后端、不上传、不需要账号。

**线上地址**：<https://asulazi.github.io/Countdown_Day/>

## 特色

- **自然日 + 工作日双模式倒数**：同一条记录同时显示"还有 81 天"和"还有 52 个工作日"
- **工作日计算含法定节假日与调休补班**：周末补班算上班，法定假日即使在工作日也算休息
- **工作日日历页**：月历上一眼看出哪天休、哪天补班，显示农历与节日；可手动标记任意日期为上班/休息（优先级最高）
- **公历 / 农历**：农历可当日期类型选，支持闰月；预览实时显示换算后的公历日期与星期
- **归档**：首页「归档」筛选可查看已归档记录，支持一键取消归档恢复
- **重复规则**：不重复 / 每年 / 每月 / 每周 / 每年（农历），支持截止日期
- 分类、置顶、归档、筛选、排序、深色模式、JSON 导入导出备份

## 安装到 iPhone

1. 用 **Safari** 打开线上地址（不要用微信/Chrome 内置浏览器）
2. 点底部「分享」按钮 → 「添加到主屏幕」
3. 主屏幕出现「倒数日」图标，点开全屏运行，完全离线可用

> 必须添加到主屏幕：iOS 会清理 7 天未访问的网站数据，但主屏幕 PWA 不受此限制。

## 本地开发

```bash
npm install
npm run dev        # http://localhost:5173/Countdown_Day/
npm test           # 40 个单元测试（日期 / 工作日 / 重复规则 / 农历）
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

## 更新节假日数据

法定节假日来自 [holiday-cn](https://github.com/NateScarlet/holiday-cn)（MIT，自动抓取国务院公告），已内置 2025–2027 年。

每年国务院发布次年安排后（一般 11–12 月）执行：

```bash
npm run holidays -- 2028
```

若本机 TLS 被安全软件替换证书导致 `UNABLE_TO_VERIFY_LEAF_SIGNATURE`，可设置 `NODE_EXTRA_CA_CERTS` 指向公司根证书，或用 PowerShell 直接下载：

```powershell
Invoke-WebRequest "https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/2028.json" -OutFile 2028.json
```

未收录的年份，App 会按"周一至周五上班"估算并在界面上标注「估算」。

## 数据备份

设置页 → 导出备份 / 导入备份（JSON）。重要数据建议定期导出一份到「文件」App。

## 工作日判定优先级

1. 用户手动覆盖（工作日页点击日期设置）
2. 法定节假日数据（含调休补班的周末）
3. 默认规则：周一至周五上班

计数口径：自然日 = `目标日 - 今天`；工作日 = `(今天, 目标日]` 区间内的工作日个数（目标日算、今天不算）。

## 技术栈

Vite 5 + Vue 3 + Dexie（IndexedDB）+ vite-plugin-pwa（Workbox）+ lunar-javascript。
与 [cost-soft](https://github.com/Asulazi/cost-soft)、[electronic_wardrobe](https://github.com/Asulazi/electronic_wardrobe) 同一套部署方式（GitHub Pages）。
