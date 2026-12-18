<template>
  <div
    class="art-ph"
    :class="[`sz-${size}`, theme.cls]"
    :style="{ aspectRatio: ratio }"
    role="img"
    :aria-label="`${categoryName || '校园闲置'} 分类插画`"
  >
    <div class="art-glow" aria-hidden="true" />
    <svg class="art-wave" viewBox="0 0 240 80" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 54 C64 30, 140 72, 240 42 L240 80 L0 80 Z" />
    </svg>

    <div class="art-medallion" aria-hidden="true">
      <!-- 教材书籍 -->
      <svg v-if="theme.kind === 'books'" viewBox="0 0 28 28" fill="none">
        <path
          d="M5.5 6.5A2.5 2.5 0 0 1 8 4h5.5v19H8a2.5 2.5 0 0 0-2.5 2V6.5Zm17 0A2.5 2.5 0 0 0 20 4h-5.5v19H20a2.5 2.5 0 0 1 2.5 2V6.5Z"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linejoin="round"
        />
      </svg>
      <!-- 衣物鞋帽 -->
      <svg v-else-if="theme.kind === 'clothes'" viewBox="0 0 28 28" fill="none">
        <path
          d="M9.5 5.5 14 8l4.5-2.5 4.5 3.5-2.5 4-2-1.2V23H9.5V11.8l-2 1.2-2.5-4 4.5-3.5Z"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linejoin="round"
        />
      </svg>
      <!-- 生活用品 -->
      <svg v-else-if="theme.kind === 'daily'" viewBox="0 0 28 28" fill="none">
        <path
          d="M6.5 9.5h12v8a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5v-8Zm12 2H21a2.5 2.5 0 0 1 0 5h-2.5M10 4.5v2m5-2v2"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <!-- 小家电与数码 -->
      <svg v-else-if="theme.kind === 'appliance'" viewBox="0 0 28 28" fill="none">
        <rect
          x="5.5"
          y="5.5"
          width="17"
          height="12"
          rx="2.5"
          stroke="currentColor"
          stroke-width="1.7"
        />
        <path
          d="M10.5 22.5h7M14 17.5v5"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        />
      </svg>
      <!-- 文具杂物 -->
      <svg v-else-if="theme.kind === 'stationery'" viewBox="0 0 28 28" fill="none">
        <path
          d="m18.5 5.5 4 4-11 11-4.8.8.8-4.8 11-11Z"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linejoin="round"
        />
        <path d="m16 8 4 4" stroke="currentColor" stroke-width="1.7" />
      </svg>
      <!-- 体育器材 -->
      <svg v-else-if="theme.kind === 'sports'" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="9" stroke="currentColor" stroke-width="1.7" />
        <path
          d="M7.5 8.5c3 3 3 8 0 11m13-11c-3 3-3 8 0 11M5.5 14h17"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
      <!-- 默认钱塘叶脉 -->
      <svg v-else viewBox="0 0 28 28" fill="none">
        <path
          d="M21.5 6.5c-8.5.5-14 5.5-14.5 14.5 9-.5 14-6 14.5-14.5Z"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linejoin="round"
        />
        <path
          d="M7 21c3.5-3.5 6.5-6 10.5-8.5"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
        />
      </svg>
    </div>

    <span v-if="size !== 'sm' && categoryName" class="art-label">{{ categoryName }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  categoryName?: string
  size?: 'sm' | 'md' | 'lg'
  ratio?: string
}

const props = withDefaults(defineProps<Props>(), {
  categoryName: '',
  size: 'md',
  ratio: '16 / 9',
})

const theme = computed(() => {
  const name = props.categoryName
  if (name.includes('书') || name.includes('教材')) return { kind: 'books', cls: 't-emerald' }
  if (name.includes('衣') || name.includes('鞋')) return { kind: 'clothes', cls: 't-amber' }
  if (name.includes('生活')) return { kind: 'daily', cls: 't-sage' }
  if (name.includes('家电') || name.includes('数码')) return { kind: 'appliance', cls: 't-slate' }
  if (name.includes('文具')) return { kind: 'stationery', cls: 't-moss' }
  if (name.includes('体育')) return { kind: 'sports', cls: 't-terracotta' }
  return { kind: 'default', cls: 't-emerald' }
})
</script>

<style scoped>
.art-ph {
  position: relative;
  width: 100%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}

.t-emerald {
  background: linear-gradient(145deg, #e7f3ec 0%, #f5f9f6 100%);
  color: #266441;
}

.t-amber {
  background: linear-gradient(145deg, #fbefe3 0%, #fdf8f3 100%);
  color: #a85417;
}

.t-sage {
  background: linear-gradient(145deg, #e8f1ee 0%, #f5f8f7 100%);
  color: #2b675b;
}

.t-slate {
  background: linear-gradient(145deg, #e9eff4 0%, #f5f8fb 100%);
  color: #2c5b84;
}

.t-moss {
  background: linear-gradient(145deg, #eef3e6 0%, #f8faf5 100%);
  color: #496b2c;
}

.t-terracotta {
  background: linear-gradient(145deg, #f9ece8 0%, #fcf6f4 100%);
  color: #9e4830;
}

.art-glow {
  position: absolute;
  width: 130px;
  height: 130px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.72);
  filter: blur(18px);
  top: -28px;
  left: -20px;
}

.art-wave {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 44%;
  fill: rgba(255, 255, 255, 0.45);
  pointer-events: none;
}

.art-medallion {
  position: relative;
  z-index: 1;
  width: 48px;
  height: 48px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow: 0 4px 12px rgba(18, 28, 22, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
}

.art-medallion svg {
  width: 24px;
  height: 24px;
}

.sz-sm .art-medallion {
  width: 38px;
  height: 38px;
  border-radius: 11px;
}

.sz-sm .art-medallion svg {
  width: 19px;
  height: 19px;
}

.sz-lg .art-medallion {
  width: 68px;
  height: 68px;
  border-radius: 20px;
}

.sz-lg .art-medallion svg {
  width: 34px;
  height: 34px;
}

.art-label {
  position: absolute;
  left: 12px;
  bottom: 10px;
  z-index: 1;
  font-size: 11px;
  font-weight: 500;
  opacity: 0.72;
  letter-spacing: 0.2px;
}

.sz-lg .art-label {
  left: 18px;
  bottom: 14px;
  font-size: 12px;
}
</style>
