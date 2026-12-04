<template>
  <div class="empty-state">
    <div class="ico" aria-hidden="true">{{ icon }}</div>
    <h4>{{ title }}</h4>
    <p v-if="description">{{ description }}</p>
    <div v-if="actionText || secondaryText" class="acts">
      <AppButton v-if="secondaryText" variant="ghost" @click="emit('secondary')">
        {{ secondaryText }}
      </AppButton>
      <AppButton v-if="actionText" @click="emit('action')">{{ actionText }}</AppButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppButton from './AppButton.vue'

// 空态：说明"为什么空"并给下一步动作（区分真空白与筛选空由调用方换文案）
interface Props {
  title?: string
  description?: string
  icon?: string
  actionText?: string
  secondaryText?: string
}

withDefaults(defineProps<Props>(), {
  title: '这里还没有内容',
  description: '',
  icon: '□',
  actionText: '',
  secondaryText: '',
})

const emit = defineEmits<{
  (e: 'action'): void
  (e: 'secondary'): void
}>()
</script>

<style scoped>
.empty-state {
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
  border-radius: var(--r-8);
  background: var(--c-ink-100);
  color: var(--c-ink-400);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-16);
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
  max-width: 380px;
  margin-bottom: var(--sp-24);
}

.acts {
  display: flex;
  gap: var(--sp-12);
}
</style>
