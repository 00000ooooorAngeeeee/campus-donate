<template>
  <ErrorBoundary>
    <RouterView />
  </ErrorBoundary>
  <ToastHost />
</template>

<script setup lang="ts">
// 根组件只承担路由出口、错误边界与全局提示宿主；
// 字体、背景、焦点可见性等全局基线在 styles/base.css
import ErrorBoundary from '@/components/layout/ErrorBoundary.vue'
import ToastHost from '@/components/layout/ToastHost.vue'
</script>
