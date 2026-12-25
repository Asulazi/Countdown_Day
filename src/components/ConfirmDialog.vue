<script setup>
/**
 * 二次确认弹窗（全局单例，挂在 App.vue）
 * 由 lib/confirm.js 的 useConfirm() 驱动，不直接使用本组件
 */
import { useConfirm, resolveConfirm } from '../lib/confirm.js'
import Icon from './Icon.vue'

const { state } = useConfirm()
</script>

<template>
  <Transition name="cf">
    <div v-if="state.open" class="cf-backdrop" @click.self="resolveConfirm(false)">
      <div class="cf-card" role="alertdialog" aria-modal="true" :aria-label="state.title">
        <div class="cf-body">
          <h3 class="cf-title">{{ state.title }}</h3>
          <p v-if="state.message" class="cf-msg">{{ state.message }}</p>
        </div>
        <div class="cf-actions">
          <button class="cf-btn" @click="resolveConfirm(false)">{{ state.cancelText }}</button>
          <button class="cf-btn" :class="{ danger: state.danger }" @click="resolveConfirm(true)">{{ state.confirmText }}</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.cf-backdrop {
  position: fixed; inset: 0; z-index: 300;
  background: rgba(0, 0, 0, 0.42);
  display: flex; align-items: center; justify-content: center;
  padding: 24px;
}
.cf-card {
  width: 100%; max-width: 300px;
  background: var(--bg-elevated);
  border-radius: 18px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.22);
  overflow: hidden;
  animation: cfIn 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}
@keyframes cfIn { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
.cf-body { padding: 22px 20px 18px; text-align: center; }
.cf-title { margin: 0; font-size: 16px; font-weight: 600; color: var(--text); }
.cf-msg { margin: 8px 0 0; font-size: 13px; line-height: 1.55; color: var(--text-secondary); }
.cf-actions { display: flex; border-top: 0.5px solid var(--border); }
.cf-btn {
  flex: 1; height: 48px; font-size: 15px; font-weight: 500;
  color: var(--text); background: transparent;
}
.cf-btn:first-child { border-right: 0.5px solid var(--border); color: var(--text-secondary); }
.cf-btn.danger { color: var(--holiday); font-weight: 600; }
.cf-btn:active { background: var(--bg-sunken); }

.cf-enter-active, .cf-leave-active { transition: opacity 0.18s ease; }
.cf-enter-from, .cf-leave-to { opacity: 0; }
</style>
