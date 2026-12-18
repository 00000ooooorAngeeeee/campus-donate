// 极轻量全局提示：提交成功要让用户在跳页后仍看到"送到哪个驿站"，
// 所以提示状态放在模块级而不是某个页面组件里（页面卸载提示会一起消失）
import { reactive } from 'vue'

export type ToastVariant = 'success' | 'error' | 'warning'

export interface ToastItem {
  id: number
  /** 标题：一句话说清结果，例如"已取消预约" */
  message: string
  variant: ToastVariant
  /** 补充说明：下一步该做什么，例如"数量已归还，需要重新预约" */
  detail?: string
}

const toasts = reactive<ToastItem[]>([])
let seq = 0

export function showToast(
  message: string,
  variant: ToastVariant = 'success',
  detail?: string,
  duration = 3000,
): void {
  const id = ++seq
  toasts.push({ id, message, variant, detail })
  window.setTimeout(() => dismissToast(id), duration)
}

export function dismissToast(id: number): void {
  const index = toasts.findIndex((item) => item.id === id)
  if (index >= 0) toasts.splice(index, 1)
}

export function useToast() {
  return { toasts, showToast, dismissToast }
}
