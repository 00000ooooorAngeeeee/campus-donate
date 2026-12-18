<template>
  <RouterLink
    class="item-card"
    :class="{ 'is-sold': item.available === 0 }"
    :to="`/items/${item.id}`"
  >
    <div class="media-wrap">
      <!-- 有图走 blur-up；无图用定制分类渐变插画，告别灰框占位 -->
      <BlurUpImage
        v-if="item.images.length"
        :src="`/uploads/${item.images[0]}`"
        :alt="item.title"
        ratio="16 / 9"
      />
      <CategoryArtPlaceholder v-else :category-name="item.categoryName" ratio="16 / 9" />
    </div>

    <div class="body">
      <h3 class="title">{{ item.title }}</h3>

      <div class="tags">
        <AppTag>{{ item.categoryName }}</AppTag>
        <AppTag :variant="CONDITION_VARIANT[item.condition]">{{
          CONDITION_TEXT[item.condition]
        }}</AppTag>
      </div>

      <div class="foot">
        <span class="qty" :class="{ low: item.available === 1, empty: item.available === 0 }">
          <span class="qty-mark" aria-hidden="true">{{
            item.available > 1 ? '●' : item.available === 1 ? '▲' : '○'
          }}</span>
          {{
            item.available > 0
              ? item.available === 1
                ? '仅剩 1 件'
                : `余 ${item.available} 件`
              : '已约满锁单'
          }}
        </span>
        <span class="station" :title="item.stationName">{{ item.stationName }}</span>
      </div>
    </div>
  </RouterLink>
</template>

<script setup lang="ts">
// 业务组件：只负责一张卡片的展示，发请求与路由参数由页面负责
import AppTag from '@/components/base/AppTag.vue'
import BlurUpImage from '@/components/base/BlurUpImage.vue'
import CategoryArtPlaceholder from '@/components/business/CategoryArtPlaceholder.vue'
import { CONDITION_TEXT, type Condition, type DiscoverItem } from '@/types'

interface Props {
  item: DiscoverItem
}

defineProps<Props>()

// 成色对应标签语义色：全新最"新"，可用偏中性
const CONDITION_VARIANT: Record<Condition, 'success' | 'primary' | 'neutral'> = {
  NEW: 'success',
  GOOD: 'primary',
  USABLE: 'neutral',
}
</script>

<style scoped>
.item-card {
  display: flex;
  flex-direction: column;
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  overflow: hidden;
  transition:
    transform var(--dur-base) var(--dur-ease),
    box-shadow var(--dur-base) var(--dur-ease),
    border-color var(--dur-base) var(--dur-ease);
}

.item-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--sh-2);
  border-color: rgba(47, 125, 79, 0.24);
  text-decoration: none;
}

.media-wrap {
  position: relative;
  aspect-ratio: 16 / 9;
  flex: none;
  overflow: hidden;
  border-bottom: 1px solid var(--c-line-soft);
}

.body {
  padding: var(--sp-12) var(--sp-16) var(--sp-16);
  display: flex;
  flex-direction: column;
  flex: 1;
}

.title {
  /* 固定两行高度：短标题不会把下方余量/驿站顶上来，网格才不会参差 */
  min-height: 41px;
  font-size: var(--fs-14);
  font-weight: 600;
  line-height: 1.45;
  color: var(--c-ink-800);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-4);
  margin-top: var(--sp-8);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-8);
  margin-top: auto;
  padding-top: var(--sp-8);
  border-top: 1px dashed var(--c-line-soft);
  font-size: var(--fs-12);
}

.qty {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--c-primary-d);
  font-weight: 600;
  flex: none;
}

.qty-mark {
  font-size: 9px;
  line-height: 1;
}

/* 余量 1 件转暖橙：形状 + 文案 + 颜色三重提示 */
.qty.low {
  color: var(--c-accent-d);
}

.qty.empty {
  color: var(--c-ink-400);
  font-weight: 500;
}

.station {
  color: var(--c-ink-400);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* 已约满仍保留展示：降轻图片饱和但保证文字与标签始终满足 WCAG AA 对比度 */
.item-card.is-sold .media-wrap {
  opacity: 0.72;
}

.item-card.is-sold .title {
  color: var(--c-ink-500);
}
</style>
