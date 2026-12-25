import { createApp } from 'vue'
import App from './App.vue'
import { db } from './db/index.js'
import './styles/global.css'

const BASE = import.meta.env.BASE_URL

// 应用主题（优先用户设置，其次跟随系统）
function applyTheme(theme) {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  const dark = theme === 'dark' || (theme === 'auto' && prefersDark)
  document.documentElement.classList.toggle('dark', dark)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', dark ? '#15161a' : '#f7f5f0')
}

window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  const saved = localStorage.getItem('countdown-theme')
  applyTheme(saved || 'auto')
})

// 启动时先用上次缓存的主题，避免闪白
try {
  applyTheme(localStorage.getItem('countdown-theme') || 'auto')
} catch {
  applyTheme('auto')
}

if (import.meta.env.PROD) {
  // 新 SW 接管页面时自动刷新一次（首次注册时 controller 从无到有也会触发，正好把页面换成缓存版）
  let refreshing = false
  navigator.serviceWorker?.addEventListener('controllerchange', () => {
    if (refreshing) return
    refreshing = true
    location.replace(BASE)
  })

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE })
      await registration.update()
      // skipWaiting + clientsClaim 会在安装完成后立刻激活并接管所有页面 → 触发 controllerchange 自动刷新
      // 这里只负责兜底：若浏览器迟迟不接管（例如老页面在后台），由用户在「设置 → 清理缓存」手动触发
    } catch {
      // 离线时保持当前版本可用
    }
  })
}

db.open().catch((error) => {
  console.error('本地数据库初始化失败', error)
})

createApp(App).mount('#app')

// 开发模式下暴露 store，供 Playwright 等待初始化完成（生产构建不包含）
if (import.meta.env.DEV) {
  import('./store.js').then(({ store: s }) => { window.__cdStore = s })
}
