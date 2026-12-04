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
  border-radius: var(--r-8);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    border-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}

.app-btn:disabled {
  cursor: not-allowed;
}

.sz-sm {
  height: 30px;
  padding: 0 var(--sp-12);
  font-size: var(--fs-12);
}

.sz-md {
  height: 36px;
  padding: 0 var(--sp-16);
  font-size: var(--fs-14);
}

.sz-lg {
  height: 42px;
  padding: 0 var(--sp-24);
  font-size: var(--fs-16);
}

.is-block {
  display: flex;
  width: 100%;
}

.is-primary {
  background: var(--c-primary);
  border-color: var(--c-primary);
  color: var(--c-white);
}

.is-primary:hover:not(:disabled) {
  background: var(--c-primary-d);
  border-color: var(--c-primary-d);
}

.is-ghost {
  background: var(--c-white);
  border-color: var(--c-line);
  color: var(--c-ink-600);
}

.is-ghost:hover:not(:disabled) {
  border-color: var(--c-primary);
  color: var(--c-primary);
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
