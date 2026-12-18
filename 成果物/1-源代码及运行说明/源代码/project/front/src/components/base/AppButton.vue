<template>
  <button
    class="app-btn"
    :class="[`is-${variant}`, `sz-${size}`, { 'is-block': block, 'is-loading': loading }]"
    :type="type"
    :disabled="disabled || loading"
    @click="onClick"
  >
    <span v-if="loading" class="spinner" aria-hidden="true" />
    <slot />
  </button>
</template>

<script setup lang="ts">
// 纯展示组件：不引 store、不发请求，所有状态由 props 决定
interface Props {
  variant?: 'primary' | 'ghost' | 'danger' | 'text'
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit'
  block?: boolean
  disabled?: boolean
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  block: false,
  disabled: false,
  loading: false,
})

const emit = defineEmits<{ (e: 'click', ev: MouseEvent): void }>()

function onClick(ev: MouseEvent): void {
  // 禁用态不冒泡：避免父级把"点了但没反应"当成一次有效操作
  if (props.disabled || props.loading) return
  emit('click', ev)
}
</script>

<style scoped>
.app-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-8);
  border: 1px solid transparent;
  border-radius: 10px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    border-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease),
    transform var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}

.app-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.app-btn:disabled {
  cursor: not-allowed;
}

.sz-sm {
  height: 32px;
  padding: 0 var(--sp-12);
  border-radius: 9px;
  font-size: var(--fs-12);
}

.sz-md {
  height: 38px;
  padding: 0 var(--sp-16);
  font-size: var(--fs-14);
}

.sz-lg {
  height: 44px;
  padding: 0 var(--sp-24);
  border-radius: 12px;
  font-size: var(--fs-14);
  font-weight: 600;
}

.is-block {
  display: flex;
  width: 100%;
}

.is-primary {
  background: linear-gradient(180deg, #338655 0%, #276e45 100%);
  border-color: #266a42;
  color: var(--c-white);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 1px 3px rgba(34, 94, 59, 0.22);
}

.is-primary:hover:not(:disabled) {
  background: linear-gradient(180deg, #2d7a4c 0%, #215e3a 100%);
  border-color: #1f5a37;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 4px 12px rgba(34, 94, 59, 0.25);
}

.is-ghost {
  background: var(--c-white);
  border-color: var(--c-line);
  color: var(--c-ink-700);
  box-shadow: 0 1px 2px rgba(16, 26, 20, 0.03);
}

.is-ghost:hover:not(:disabled) {
  border-color: rgba(47, 125, 79, 0.4);
  color: var(--c-primary-d);
  background: var(--c-bg-soft);
}

.is-danger {
  background: var(--c-danger);
  border-color: var(--c-danger);
  color: var(--c-white);
}

.is-danger:hover:not(:disabled) {
  box-shadow: var(--sh-1);
  filter: brightness(0.94);
}

.is-text {
  height: auto;
  padding: 0;
  background: transparent;
  border-color: transparent;
  color: var(--c-primary);
}

.is-text:hover:not(:disabled) {
  color: var(--c-primary-d);
  text-decoration: underline;
}

.app-btn:disabled {
  background: var(--c-ink-100);
  border-color: var(--c-line);
  color: var(--c-ink-300);
}

.spinner {
  width: 12px;
  height: 12px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: var(--r-pill);
  animation: app-btn-spin calc(var(--dur-slow) * 2) linear infinite;
}

@keyframes app-btn-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
