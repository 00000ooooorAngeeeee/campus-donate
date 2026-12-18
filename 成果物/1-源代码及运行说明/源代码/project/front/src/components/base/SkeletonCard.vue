<template>
  <div class="sk" :class="`sk-${variant}`" aria-hidden="true">
    <!-- 骨架块的尺寸取自原型物品卡片：媒体区 156px + 两行标题 + 标签行 + 底栏，
         加载完成换成真实卡片时高度不跳（原型 09 交互说明第 1 条） -->
    <div v-if="variant === 'card'" class="sk-media" />
    <div v-else class="sk-thumb" />

    <div class="sk-body">
      <div class="sk-line sk-line-title" />
      <div class="sk-line sk-line-sub" />
      <div v-if="variant === 'card'" class="sk-tags">
        <span class="sk-chip" />
        <span class="sk-chip sk-chip-short" />
      </div>
      <div v-if="variant === 'card'" class="sk-foot">
        <span class="sk-line sk-line-qty" />
        <span class="sk-line sk-line-station" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  /** card = 发现页物品卡；row = 记录类横向列表项 */
  variant?: 'card' | 'row'
}

withDefaults(defineProps<Props>(), {
  variant: 'card',
})
</script>

<style scoped>
.sk {
  background: var(--c-white);
  border: 1px solid var(--c-line-soft);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  overflow: hidden;
}

.sk-card {
  display: flex;
  flex-direction: column;
}

.sk-row {
  display: flex;
  align-items: center;
  gap: var(--sp-12);
  padding: var(--sp-12);
}

/* 与真实卡片媒体区同比例，是"不跳布局"的关键 */
.sk-media {
  aspect-ratio: 16 / 9;
  height: auto;
  border-bottom: 1px solid var(--c-line-soft);
}

.sk-thumb {
  width: 64px;
  height: 64px;
  flex: none;
  border-radius: var(--r-4);
}

.sk-body {
  padding: var(--sp-12) var(--sp-16) var(--sp-16);
  flex: 1;
}

.sk-row .sk-body {
  padding: 0;
}

.sk-line,
.sk-chip,
.sk-media,
.sk-thumb {
  background: linear-gradient(
    90deg,
    var(--c-ink-100) 25%,
    var(--c-bg-soft) 37%,
    var(--c-ink-100) 63%
  );
  background-size: 400% 100%;
  animation: sk-shimmer calc(var(--dur-slow) * 3.5) ease-in-out infinite;
}

.sk-line {
  height: 14px;
  border-radius: var(--r-4);
  margin-bottom: var(--sp-8);
}

.sk-line-title {
  width: 82%;
}

.sk-line-sub {
  width: 54%;
  margin-bottom: 0;
}

.sk-tags {
  display: flex;
  gap: var(--sp-4);
  height: 22px;
  align-items: center;
  margin-top: var(--sp-8);
}

.sk-chip {
  width: 52px;
  height: 18px;
  border-radius: var(--r-4);
}

.sk-chip-short {
  width: 40px;
}

.sk-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: var(--sp-12);
  padding-top: var(--sp-8);
  border-top: 1px dashed var(--c-line-soft);
}

.sk-foot .sk-line {
  height: 12px;
  margin-bottom: 0;
}

.sk-line-qty {
  width: 48px;
}

.sk-line-station {
  width: 96px;
}

@keyframes sk-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}
</style>
