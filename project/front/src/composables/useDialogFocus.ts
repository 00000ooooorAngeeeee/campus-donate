// 原生 <dialog> 在 Chromium 里 Tab 到最后一个控件会把焦点交给浏览器地址栏，
// 关闭后也不保证回到触发按钮；这里补齐这两点，两个弹窗共用
import { nextTick, ref, watch, type Ref } from 'vue'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function useDialogFocus(
  dialogRef: Ref<HTMLDialogElement | null>,
  open: Ref<boolean>,
  getTrigger?: () => HTMLElement | null,
): { onKeydown: (e: KeyboardEvent) => void } {
  const lastFocused = ref<HTMLElement | null>(null)

  watch(open, async (value) => {
    await nextTick()
    const dialog = dialogRef.value
    if (!dialog) return
    if (value && !dialog.open) {
      // 记住是谁打开的弹窗，关闭时把焦点还回去，键盘用户不会"丢位置"。
      // 异步提交的按钮在 loading 时会被 disabled、焦点已落到 body，所以允许调用方先存触发元素。
      lastFocused.value = getTrigger?.() ?? (document.activeElement as HTMLElement | null)
      dialog.showModal()
      dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    }
    if (!value && dialog.open) {
      dialog.close()
      lastFocused.value?.focus()
      lastFocused.value = null
    }
  })

  // Tab / Shift+Tab 在首尾之间回环，焦点始终留在弹窗内
  function onKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return
    const dialog = dialogRef.value
    if (!dialog) return
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return { onKeydown }
}
