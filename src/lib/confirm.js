/**
 * 通用二次确认弹窗
 *
 * 用法：
 *   const confirm = useConfirm()
 *   if (await confirm({ title: '删除这个倒数日？', message: '删除后无法恢复', danger: true })) { ... }
 *
 * 替代浏览器原生 confirm()：iOS PWA 里原生弹窗很丑，且无法自定义按钮文字
 */
import { ref } from 'vue'

const state = ref({ open: false, title: '', message: '', confirmText: '确认', cancelText: '取消', danger: false, _resolve: null })

export function useConfirm() {
  function ask(opt = {}) {
    return new Promise((resolve) => {
      state.value = {
        open: true,
        title: opt.title || '确认操作',
        message: opt.message || '',
        confirmText: opt.confirmText || '确认',
        cancelText: opt.cancelText || '取消',
        danger: Boolean(opt.danger),
        _resolve: resolve
      }
    })
  }
  return { ask, state }
}

/** 内部：用户点按钮后关闭并回传结果 */
export function resolveConfirm(result) {
  const r = state.value._resolve
  state.value.open = false
  state.value._resolve = null
  r?.(result)
}
