<template>
  <main id="main-content" class="page-container">
    <header v-if="title || $slots.actions" class="page-head">
      <div class="titles">
        <h1 v-if="title">{{ title }}</h1>
        <p v-if="description">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="acts">
        <slot name="actions" />
      </div>
    </header>

    <slot />
  </main>
</template>

<script setup lang="ts">
// 用户端页面容器：统一 1280 内容宽度与页面留白，
// 页面只关心内容，不再各写一遍 margin/padding
interface Props {
  title?: string
  description?: string
}

withDefaults(defineProps<Props>(), {
  title: '',
  description: '',
})
</script>

<style scoped>
.page-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: var(--sp-24) var(--sp-32) var(--sp-48);
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--sp-16);
  margin-bottom: var(--sp-16);
}

h1 {
  /* 标题随视口收缩：1280 下 20px，窄屏最低 18px，不靠多套断点 */
  font-size: clamp(18px, 0.6vw + 14px, 20px);
  font-weight: 600;
  line-height: 1.4;
}

p {
  margin-top: var(--sp-4);
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.acts {
  display: flex;
  align-items: center;
  gap: var(--sp-8);
  flex: none;
}

@media (max-width: 900px) {
  .page-container {
    padding: var(--sp-16) var(--sp-16) var(--sp-32);
  }
}
</style>
