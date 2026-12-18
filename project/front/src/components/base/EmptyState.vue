<template>
  <div class="empty-state">
    <div class="ico" aria-hidden="true">
      <span v-if="icon !== '□'" class="ico-txt">{{ icon }}</span>
      <svg v-else viewBox="0 0 24 24" fill="none">
        <path
          d="M4.5 9.5 12 5l7.5 4.5v6.2a1.8 1.8 0 0 1-.9 1.56l-5.7 3.24a1.8 1.8 0 0 1-1.8 0l-5.7-3.24a1.8 1.8 0 0 1-.9-1.56V9.5Z"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linejoin="round"
        />
        <path d="M4.8 9.7 12 13.8l7.2-4.1M12 13.8v6.8" stroke="currentColor" stroke-width="1.5" />
      </svg>
    </div>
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
  width: 56px;
  height: 56px;
  border-radius: 18px;
  background: linear-gradient(145deg, var(--c-primary-100), var(--c-white));
  border: 1px solid var(--c-line);
  box-shadow: var(--sh-1);
  color: var(--c-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--sp-16);
}

.ico svg {
  width: 26px;
  height: 26px;
}

.ico-txt {
  font-size: var(--fs-14);
  font-weight: 600;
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
