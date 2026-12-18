<template>
  <div class="error-state" role="alert">
    <div class="ico" aria-hidden="true">{{ icon }}</div>
    <h4>{{ title }}</h4>
    <p v-if="message">{{ message }}</p>
    <div v-if="retryText" class="acts">
      <AppButton @click="emit('retry')">{{ retryText }}</AppButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppButton from './AppButton.vue'

// 错误态不复用空态：一个表示"没加载出来"，一个表示"本来就没有"，
// 给用户的心理预期正好相反（原型 09 交互说明第 2 条）
interface Props {
  title?: string
  message?: string
  icon?: string
  retryText?: string
}

withDefaults(defineProps<Props>(), {
  title: '没能加载出来',
  message: '',
  icon: '!',
  retryText: '重新加载',
})

const emit = defineEmits<{ (e: 'retry'): void }>()
</script>

<style scoped>
/* min-height 对齐一张物品卡的高度：态与态切换时不产生整页跳动 */
.error-state {
  min-height: 280px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--sp-32) var(--sp-24);
}

.ico {
  width: 34px;
  height: 34px;
  border-radius: var(--r-pill);
  background: var(--c-danger-s);
  color: var(--c-danger);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-16);
  font-weight: 600;
  margin-bottom: var(--sp-16);
}

h4 {
  font-size: var(--fs-16);
  font-weight: 600;
  margin-bottom: var(--sp-8);
}

p {
  color: var(--c-ink-400);
  font-size: var(--fs-14);
  line-height: 1.8;
  max-width: 360px;
  margin-bottom: var(--sp-24);
}

.acts {
  display: flex;
  gap: var(--sp-12);
}
</style>
