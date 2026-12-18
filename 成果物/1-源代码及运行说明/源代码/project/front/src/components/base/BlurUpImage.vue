<template>
  <div class="blur-up" :class="{ 'is-loaded': loaded }" :style="{ aspectRatio: ratio }">
    <!-- 20px 占位的放大模糊版：内联 SVG 不发请求，弱网下先有内容再等原图 -->
    <svg class="ph" viewBox="0 0 20 15" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="blur-up-ph" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="var(--c-primary-200)" />
          <stop offset="100%" stop-color="var(--c-ink-200)" />
        </linearGradient>
      </defs>
      <rect width="20" height="15" fill="url(#blur-up-ph)" />
    </svg>

    <img
      v-if="src && !failed"
      class="sharp"
      :class="{ loaded }"
      :src="src"
      :alt="alt"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      @load="loaded = true"
      @error="failed = true"
    />
    <span v-if="!src || failed" class="fallback" role="img" :aria-label="`${alt}，暂未上传`">
      图片占位
    </span>
  </div>
</template>

<script setup lang="ts">
// 纯展示组件：不引 store、不发请求。
// 外层用 aspect-ratio 固定尺寸，图片加载前后容器高度不变，避免 CLS。
import { ref } from 'vue'

interface Props {
  src?: string
  alt: string
  /** 传 CSS aspect-ratio 值，例如 "4 / 3"、"16 / 9"、"1 / 1" */
  ratio?: string
  /** 详情主图首屏需要立即加载，列表保持 lazy */
  eager?: boolean
}

withDefaults(defineProps<Props>(), {
  src: '',
  ratio: '4 / 3',
  eager: false,
})

const loaded = ref(false)
const failed = ref(false)
</script>

<style scoped>
.blur-up {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--c-bg-soft);
}

.ph {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  filter: blur(12px);
  transform: scale(1.12);
  transition: opacity var(--dur-slow) var(--dur-ease);
}

.is-loaded .ph {
  opacity: 0;
}

.sharp {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity var(--dur-slow) var(--dur-ease);
}

.sharp.loaded {
  opacity: 1;
}

.fallback {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--c-ink-300);
  font-size: var(--fs-12);
  letter-spacing: 1px;
}
</style>
