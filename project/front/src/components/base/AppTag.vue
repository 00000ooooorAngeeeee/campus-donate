<template>
  <span class="app-tag" :class="[`is-${variant}`, `sz-${size}`]">
    <slot />
  </span>
</template>

<script setup lang="ts">
// 语义标签：颜色只表达状态，不承载业务判断（业务映射留在页面/业务组件）
interface Props {
  variant?: 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger'
  size?: 'sm' | 'md'
}

withDefaults(defineProps<Props>(), {
  variant: 'neutral',
  size: 'md',
})
</script>

<style scoped>
.app-tag {
  display: inline-flex;
  align-items: center;
  border-radius: var(--r-4);
  line-height: 1;
  white-space: nowrap;
}

.sz-sm {
  height: 18px;
  padding: 0 var(--sp-4);
  font-size: var(--fs-12);
}

.sz-md {
  height: 22px;
  padding: 0 var(--sp-8);
  font-size: var(--fs-12);
}

.is-neutral {
  background: var(--c-ink-100);
  color: var(--c-ink-600);
}

.is-primary {
  background: var(--c-primary-s);
  color: var(--c-primary-d);
}

.is-accent {
  background: var(--c-accent-s);
  color: var(--c-accent-d);
}

.is-success {
  background: var(--c-primary-s);
  color: var(--c-primary);
}

.is-warning {
  background: var(--c-warning-s);
  color: var(--c-warning-d);
}

.is-danger {
  background: var(--c-danger-s);
  color: var(--c-danger);
}
</style>
