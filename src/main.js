import { createApp } from 'vue'
import App from './App.vue'
import { db } from './db/index.js'
import './styles/global.css'

const BASE = import.meta.env.BASE_URL
const UPDATE_KEY = 'countdown-update-refresh'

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
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE })
      await registration.update()
      await new Promise((resolve) => setTimeout(resolve, 250))
      if (registration.waiting && navigator.serviceWorker.controller) {
        sessionStorage.setItem(UPDATE_KEY, '1')
        registration.waiting.postMessage({ type: 'SKIP_WAITING' })
        return
      }
      if (sessionStorage.getItem(UPDATE_KEY) === '1') {
        sessionStorage.removeItem(UPDATE_KEY)
        location.replace(BASE)
      }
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
