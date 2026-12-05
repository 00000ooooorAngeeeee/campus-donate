<template>
  <ErrorState v-if="hasError" :message="message" @retry="retry" />
  <slot v-else />
</template>

<script setup lang="ts">
// 页面级错误边界：任何一个路由组件在渲染期抛错，都降级成错误态而不是白屏。
// 只包路由出口，不吞掉子组件自己的业务错误（那些应由 AsyncState 处理）。
import { onErrorCaptured, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ErrorState from '@/components/base/ErrorState.vue'
import { useToast } from '@/composables/useToast'

const hasError = ref(false)
const message = ref('页面渲染出错，请重试。')
const route = useRoute()
const { showToast } = useToast()

let lastToastAt = 0

onErrorCaptured((err) => {
  hasError.value = true
  message.value = err instanceof Error && err.message ? err.message : '页面渲染出错，请重试。'
  console.error('[页面异常]', err)

  // 同一次渲染可能连续抛多个错，2 秒内只提示一次
  const now = Date.now()
  if (now - lastToastAt > 2000) {
    lastToastAt = now
    showToast('页面出现异常', 'error', '已为你拦住错误页，可点击重试。')
  }

  // 阻止继续冒泡到 app.config.errorHandler，避免同一次错误弹两个 toast
  return false
})

// 换页时自动复位，否则一次错误会让后续页面都被挡在错误态
watch(
  () => route.fullPath,
  () => {
    hasError.value = false
  },
)

function retry(): void {
  hasError.value = false
}
</script>

<style scoped>
:deep(.error-state) {
  min-height: 70vh;
}
</style>
