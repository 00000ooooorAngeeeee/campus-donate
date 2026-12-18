<template>
  <Teleport to="body">
    <TransitionGroup name="toast" tag="div" class="toast-host" aria-live="polite">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="`is-${toast.variant}`"
        role="status"
      >
        <span class="ic" aria-hidden="true">{{ iconOf(toast.variant) }}</span>
        <div class="content">
          <p class="title">{{ toast.message }}</p>
          <p v-if="toast.detail" class="detail">{{ toast.detail }}</p>
        </div>
        <button type="button" class="close" aria-label="关闭提示" @click="dismissToast(toast.id)">
          ×
        </button>
      </div>
    </TransitionGroup>
  </Teleport>
</template>

<script setup lang="ts">
// 全局提示宿主：挂在 App 根部，路由跳转后提示仍可存活
import { useToast, type ToastVariant } from '@/composables/useToast'

const { toasts, dismissToast } = useToast()

function iconOf(variant: ToastVariant): string {
  if (variant === 'error') return '×'
  if (variant === 'warning') return '!'
  return '✓'
}
</script>

<style scoped>
.toast-host {
  position: fixed;
  top: 72px;
  right: var(--sp-24);
  z-index: 200;
  display: flex;
  flex-direction: column;
  gap: var(--sp-8);
  width: min(360px, calc(100vw - var(--sp-32)));
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-8);
  padding: var(--sp-12);
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-left-width: 3px;
  border-radius: var(--r-8);
  box-shadow: var(--sh-2);
  pointer-events: auto;
}

.toast.is-success {
  border-left-color: var(--c-primary);
}

.toast.is-warning {
  border-left-color: var(--c-accent);
}

.toast.is-error {
  border-left-color: var(--c-danger);
}

.ic {
  width: 18px;
  height: 18px;
  flex: none;
  margin-top: 1px;
  border-radius: var(--r-pill);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--c-white);
  font-size: 10px;
}

.is-success .ic {
  background: var(--c-primary);
}

.is-warning .ic {
  background: var(--c-accent);
}

.is-error .ic {
  background: var(--c-danger);
}

.content {
  flex: 1;
  min-width: 0;
}

.title {
  font-size: var(--fs-14);
  font-weight: 600;
  line-height: 1.5;
  color: var(--c-ink-800);
}

.detail {
  margin-top: 2px;
  font-size: var(--fs-12);
  line-height: 1.6;
  color: var(--c-ink-400);
}

.close {
  flex: none;
  width: 20px;
  height: 20px;
  color: var(--c-ink-300);
  font-size: var(--fs-16);
  line-height: 1;
}

.close:hover {
  color: var(--c-ink-600);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity var(--dur-base) var(--dur-ease),
    transform var(--dur-base) var(--dur-ease);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
