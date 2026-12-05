<template>
  <ol ref="rootRef" class="timeline" :class="{ 'is-in': revealed }" role="list">
    <li
      v-for="(node, index) in nodes"
      :key="node.key"
      class="node"
      :class="`is-${node.state}`"
      :style="{ '--i': index }"
    >
      <span class="dot" aria-hidden="true" />
      <div class="tx">
        <b>{{ node.title }}</b>
        <span v-if="node.meta" class="meta">{{ node.meta }}</span>
        <span v-if="node.time" class="tm">{{ node.time }}</span>
        <p v-if="node.note" class="note">{{ node.note }}</p>
      </div>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// 三类节点：实心=已完成，空心=进行中，灰色=未来节点
interface TimelineNode {
  key: string
  title: string
  meta?: string
  time?: string
  note?: string
  state: 'done' | 'current' | 'future'
}

defineProps<{ nodes: TimelineNode[] }>()

const rootRef = ref<HTMLElement | null>(null)
const revealed = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  // 系统开启"减少动态效果"时直接显示：动画只是装饰，不能挡住信息
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || typeof IntersectionObserver === 'undefined') {
    revealed.value = true
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      revealed.value = true
      // 只播一次：首次进入即断开，来回滚动不会重复触发
      observer?.disconnect()
      observer = null
    },
    { threshold: 0.15 },
  )
  if (rootRef.value) observer.observe(rootRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<style scoped>
.timeline {
  position: relative;
}

.node {
  position: relative;
  padding: 0 0 var(--sp-16) 22px;
  /* 初始隐藏在下方 8px，进入视口后逐节点上浮淡入 */
  opacity: 0;
  transform: translateY(8px);
}

.node:last-child {
  padding-bottom: 0;
}

/* 连接线：只在节点之间画，末端不拖尾 */
.node:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 14px;
  bottom: 0;
  width: 2px;
  background: var(--c-line-soft);
}

.dot {
  position: absolute;
  left: 0;
  top: 4px;
  width: 10px;
  height: 10px;
  border-radius: var(--r-pill);
  box-sizing: border-box;
}

.is-done .dot {
  background: var(--c-primary);
}

.is-current .dot {
  background: var(--c-white);
  border: 2px solid var(--c-primary);
}

.is-future .dot {
  background: var(--c-ink-300);
}

.tx {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--sp-8);
  font-size: var(--fs-14);
  line-height: 1.5;
}

.tx b {
  color: var(--c-ink-800);
  font-weight: 600;
}

.meta {
  color: var(--c-ink-600);
  font-size: var(--fs-12);
}

.tm {
  margin-left: auto;
  color: var(--c-ink-300);
  font-size: var(--fs-12);
  font-variant-numeric: tabular-nums;
}

/* 备注（驳回原因、数量修正差额）单独占一行，避免和标题挤在一起看不清 */
.note {
  flex-basis: 100%;
  color: var(--c-ink-400);
  font-size: var(--fs-12);
  line-height: 1.7;
}

.is-future .tx b,
.is-future .meta {
  color: var(--c-ink-300);
  font-weight: 400;
}

/* 错峰 80ms 由节点序号驱动，序号通过内联自定义属性传入 */
.timeline.is-in .node {
  opacity: 1;
  transform: none;
  transition:
    opacity var(--dur-slow) var(--dur-ease),
    transform var(--dur-slow) var(--dur-ease);
  transition-delay: calc(var(--i) * 80ms);
}

@media (prefers-reduced-motion: reduce) {
  .node {
    opacity: 1;
    transform: none;
  }

  .timeline.is-in .node {
    transition: none;
  }
}
</style>
