<template>
  <div class="async-state" :aria-busy="loading">
    <!-- ① 加载中：骨架屏尺寸与真实内容一致，避免加载完成时布局跳动 -->
    <slot v-if="loading" name="skeleton">
      <div class="sk-grid">
        <SkeletonCard v-for="n in skeletonCount" :key="n" />
      </div>
    </slot>

    <!-- ② 无权限：说明边界，不提供"重试"（重试也不会变） -->
    <slot v-else-if="forbidden" name="forbidden">
      <ErrorState
        icon="403"
        title="没有查看权限"
        message="当前账号无权查看这部分内容。如需处理，请联系学生资助中心或使用管理员账号登录。"
        retry-text=""
      />
    </slot>

    <!-- ③ 加载失败：带重试，重试原地重新请求 -->
    <slot v-else-if="error" name="error" :message="error" :retry="retry">
      <ErrorState :message="error" @retry="emit('retry')" />
    </slot>

    <!-- ④ 无数据：带引导动作；文案由调用方通过插槽替换 -->
    <slot v-else-if="empty" name="empty" :retry="retry">
      <EmptyState
        title="暂时没有内容"
        description="这里还没有可展示的数据，可以稍后刷新看看。"
        action-text="刷新看看"
        @action="emit('retry')"
      />
    </slot>

    <slot v-else />
  </div>
</template>

<script setup lang="ts">
import SkeletonCard from './SkeletonCard.vue'
import ErrorState from './ErrorState.vue'
import EmptyState from './EmptyState.vue'

// 四态的统一出口：页面只传状态，不再各自拼骨架/错误/空态，
// 保证全站一致，也保证新页面零成本接入（架构文档 §6.3）
interface Props {
  loading?: boolean
  error?: string
  empty?: boolean
  /** 接口返回 1003 时由页面置为 true，与"加载失败"区分开 */
  forbidden?: boolean
  skeletonCount?: number
}

withDefaults(defineProps<Props>(), {
  loading: false,
  error: '',
  empty: false,
  forbidden: false,
  skeletonCount: 4,
})

const emit = defineEmits<{ (e: 'retry'): void }>()

function retry(): void {
  emit('retry')
}
</script>

<style scoped>
/* 默认骨架按发现页的 4 列卡片网格排；其他形状的列表用 skeleton 插槽覆盖 */
.sk-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

@media (max-width: 1100px) {
  .sk-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1023px) {
  .sk-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
}

@media (max-width: 600px) {
  .sk-grid {
    grid-template-columns: 1fr;
  }
}
</style>
