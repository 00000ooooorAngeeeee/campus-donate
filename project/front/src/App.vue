<template>
  <RouterView />
  <ToastHost />
</template>

<script setup lang="ts">
// 根组件只承担路由出口与全局提示宿主；字体、背景、焦点可见性等全局基线在 styles/base.css
import ToastHost from '@/components/layout/ToastHost.vue'
</script>
