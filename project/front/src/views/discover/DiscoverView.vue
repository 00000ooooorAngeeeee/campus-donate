<template>
  <SiteHeader />

  <PageContainer>
    <!-- 首屏把运营位/筛选/结果头也纳入四态：首屏失败时整页可重试；
         有数据后只由内层 AsyncState 管列表，切换筛选不会打断筛选条 -->
    <AsyncState :loading="initialLoading" :error="initialError" @retry="refresh">
      <template #skeleton>
        <div class="sk-page" aria-hidden="true">
          <div class="sk-masthead" />
          <div class="sk-filters" />
          <div class="sk-rhead" />
          <div class="sk-grid">
            <SkeletonCard v-for="n in PAGE_SIZE" :key="n" />
          </div>
        </div>
      </template>

      <!-- 编辑风刊头：把空间让给物品本身，只留一句话实时流转数据与一个主操作 -->
      <header class="masthead">
        <div class="masthead-main">
          <p class="masthead-eyebrow">浙江工商大学 · 钱江湾 &amp; 金沙港双驿站</p>
          <h1>钱塘流物 · 校园闲置流转</h1>
          <p class="masthead-meta">
            本学期已流转 <b>{{ summary ? summary.circulatedPieces : '—' }}</b> 件物品 · 累计减碳约
            <b>{{ summary ? summary.co2SavedKg : '—' }}</b> kg
          </p>
        </div>
        <RouterLink to="/donate" class="hero-cta">
          发布闲置 <span aria-hidden="true">→</span>
        </RouterLink>
      </header>

      <section class="filters" aria-label="筛选条件">
        <div class="frow">
          <span class="k">品类</span>
          <button
            type="button"
            class="chip"
            :class="{ on: !currentCategoryId }"
            :aria-pressed="!currentCategoryId"
            @click="selectCategory(undefined)"
          >
            全部
          </button>
          <button
            v-for="c in categories"
            :key="c.id"
            type="button"
            class="chip"
            :class="{ on: currentCategoryId === c.id }"
            :aria-pressed="currentCategoryId === c.id"
            @click="selectCategory(c.id)"
          >
            {{ c.name }}
          </button>
        </div>

        <div class="frow">
          <span class="k">驿站</span>
          <select
            class="select"
            :value="currentStationId ?? 0"
            aria-label="驿站"
            @change="onStationChange"
          >
            <option :value="0">全部驿站</option>
            <option v-for="s in stations" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>

          <span class="k k-inline">成色</span>
          <button
            v-for="c in CONDITION_OPTIONS"
            :key="c.value"
            type="button"
            class="chip multi"
            :class="{ on: currentConditions.includes(c.value) }"
            :aria-pressed="currentConditions.includes(c.value)"
            @click="toggleCondition(c.value)"
          >
            {{ c.label }}
          </button>

          <label class="switch">
            <input type="checkbox" :checked="onlyAvailable" @change="onOnlyAvailableChange" />
            <span class="track" aria-hidden="true"><span class="thumb" /></span>
            <span>仅看有货</span>
          </label>

          <form class="search" role="search" @submit.prevent="submitSearch">
            <svg class="search-ico" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.6" />
              <path
                d="m13.2 13.2 3.3 3.3"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
              />
            </svg>
            <input
              v-model="searchText"
              type="search"
              placeholder="搜索物品名称或描述"
              aria-label="搜索物品名称或描述"
              maxlength="40"
            />
            <button type="submit" aria-label="搜索">搜索</button>
          </form>
        </div>
      </section>

      <div class="rhead">
        <div class="cnt">
          共 <b>{{ data ? total : '—' }}</b> 件在架物品
        </div>
        <div class="sorts" role="group" aria-label="排序方式">
          <button
            v-for="s in SORT_OPTIONS"
            :key="s.value"
            type="button"
            class="sort"
            :class="{ on: currentSort === s.value }"
            :aria-pressed="currentSort === s.value"
            @click="selectSort(s.value)"
          >
            {{ s.label }}
          </button>
        </div>
      </div>

      <!-- 四态收口：切换筛选时只有骨架屏，不出现空白闪烁 -->
      <AsyncState
        :loading="loading"
        :error="error"
        :empty="list.length === 0"
        :skeleton-count="PAGE_SIZE"
        @retry="refresh"
      >
        <ul class="grid" aria-label="在架物品列表">
          <li
            v-for="item in list"
            :key="item.id"
            v-memo="[
              item.id,
              item.title,
              item.categoryName,
              item.condition,
              item.available,
              item.totalQty,
              item.stationName,
              item.images[0],
            ]"
            class="grid-item"
          >
            <ItemCard :item="item" />
          </li>
        </ul>

        <div class="more">
          <p v-if="loadMoreError" class="more-error" role="alert">{{ loadMoreError }}</p>
          <AppButton
            variant="ghost"
            :disabled="!hasMore || loadingMore"
            :loading="loadingMore"
            @click="loadMore"
          >
            {{ hasMore ? '加载更多' : '已经到底了' }}
          </AppButton>
        </div>

        <template #empty>
          <EmptyState
            title="还没有符合条件的物品"
            description="当前筛选下没有在架物品。可以试着放宽成色条件，或者换个品类看看。"
            action-text="看看全部"
            secondary-text="清除筛选"
            @action="viewAll"
            @secondary="clearFilters"
          />
        </template>
      </AsyncState>
    </AsyncState>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import PageContainer from '@/components/layout/PageContainer.vue'
import AsyncState from '@/components/base/AsyncState.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import AppButton from '@/components/base/AppButton.vue'
import SkeletonCard from '@/components/base/SkeletonCard.vue'
import ItemCard from '@/components/business/ItemCard.vue'
import { fetchDiscoverItems } from '@/api/items'
import { useRequest } from '@/composables/useRequest'
import { useDictStore } from '@/stores/dict'
import { BizError, type Condition, type DiscoverItem, type DiscoverSort } from '@/types'

const PAGE_SIZE = 12

const CONDITION_OPTIONS: { value: Condition; label: string }[] = [
  { value: 'NEW', label: '全新' },
  { value: 'GOOD', label: '良好' },
  { value: 'USABLE', label: '可用' },
]

const SORT_OPTIONS: { value: DiscoverSort; label: string }[] = [
  { value: 'latest', label: '最新入库' },
  { value: 'available', label: '余量从多到少' },
  { value: 'co2', label: '减碳量' },
]

const route = useRoute()
const router = useRouter()

// URL 是筛选的唯一真相：刷新、浏览器回退、复制链接给同学都能还原同一结果
function firstQuery(key: string): string {
  const value = route.query[key]
  return typeof value === 'string' ? value : ''
}

function toId(key: string): number | undefined {
  const n = Number(firstQuery(key))
  return Number.isInteger(n) && n > 0 ? n : undefined
}

const currentCategoryId = computed(() => toId('categoryId'))
const currentStationId = computed(() => toId('stationId'))
const currentConditions = computed<Condition[]>(() =>
  firstQuery('condition')
    .split(',')
    .filter((v): v is Condition => CONDITION_OPTIONS.some((c) => c.value === v)),
)
// 默认只看有货；只有显式写 0 才关闭，避免空参数把默认值改掉
const onlyAvailable = computed(() => firstQuery('onlyAvailable') !== '0')
const currentSort = computed<DiscoverSort>(() => {
  const value = firstQuery('sort')
  return value === 'available' || value === 'co2' ? value : 'latest'
})

const searchText = ref(firstQuery('keyword'))
// 第二页之后的数据单独累积：第一页由 useRequest 持有，便于统一四态
const extra = ref<DiscoverItem[]>([])
const loadedPage = ref(1)
const loadingMore = ref(false)
const loadMoreError = ref('')

function buildParams(targetPage: number) {
  return {
    categoryId: currentCategoryId.value,
    stationId: currentStationId.value,
    condition: [...currentConditions.value],
    keyword: firstQuery('keyword'),
    onlyAvailable: onlyAvailable.value,
    sort: currentSort.value,
    page: targetPage,
    size: PAGE_SIZE,
  }
}

const { data, loading, error, refresh } = useRequest(() => fetchDiscoverItems(buildParams(1)))

const list = computed(() => [...(data.value?.list ?? []), ...extra.value])
const total = computed(() => data.value?.total ?? 0)
// 字典优先用最新响应，其次吃 1 小时内存缓存：再次进入页面时筛选条不必等列表请求
const dict = useDictStore()
const categories = computed(() => {
  const fresh = data.value?.categories
  if (fresh?.length) return fresh
  return dict.categoriesFresh ? dict.categories : []
})
const stations = computed(() => {
  const fresh = data.value?.stations
  if (fresh?.length) return fresh
  return dict.stationsFresh ? dict.stations : []
})
const summary = computed(() => data.value?.summary ?? null)
const hasMore = computed(() => list.value.length < total.value)

// 列表响应里的字典写回缓存，后续 1 小时内其他页面/再次进入可直接用
watch(
  data,
  (value) => {
    if (value) dict.setFromList(value.categories, value.stations)
  },
  { immediate: true },
)

// 首屏（还没有任何数据）才让运营位/筛选一起进骨架屏；后续切筛选只动列表
const initialLoading = computed(() => loading.value && !data.value)
const initialError = computed(() => (data.value ? '' : error.value))

// 只监听 query：筛选按钮只负责改 URL，请求触发点收敛到这一处，避免多处重复请求
watch(
  () => route.query,
  () => {
    extra.value = []
    loadedPage.value = 1
    loadMoreError.value = ''
    searchText.value = firstQuery('keyword')
    void refresh()
  },
)

function updateQuery(patch: Record<string, string | undefined>): void {
  const next: Record<string, string> = {}
  for (const [key, value] of Object.entries({ ...route.query, ...patch })) {
    if (typeof value === 'string' && value) next[key] = value
  }
  void router.push({ path: '/discover', query: next })
}

function selectCategory(id?: number): void {
  updateQuery({ categoryId: id ? String(id) : undefined })
}

function selectSort(value: DiscoverSort): void {
  // latest 是默认值，不写进 URL，保持地址干净
  updateQuery({ sort: value === 'latest' ? undefined : value })
}

function onStationChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  updateQuery({ stationId: value || undefined })
}

function toggleCondition(value: Condition): void {
  const next = new Set(currentConditions.value)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  const selected = Array.from(next)
  updateQuery({ condition: selected.length ? selected.join(',') : undefined })
}

function onOnlyAvailableChange(event: Event): void {
  updateQuery({ onlyAvailable: (event.target as HTMLInputElement).checked ? undefined : '0' })
}

function submitSearch(): void {
  updateQuery({ keyword: searchText.value.trim() || undefined })
}

/** 清除筛选但保留排序：用户只是条件太窄，不是要重置浏览方式 */
function clearFilters(): void {
  updateQuery({
    categoryId: undefined,
    stationId: undefined,
    condition: undefined,
    keyword: undefined,
    onlyAvailable: undefined,
  })
}

function viewAll(): void {
  void router.push({ path: '/discover', query: {} })
}

async function loadMore(): Promise<void> {
  if (loadingMore.value || !hasMore.value) return
  loadingMore.value = true
  loadMoreError.value = ''
  try {
    const res = await fetchDiscoverItems(buildParams(loadedPage.value + 1))
    extra.value = [...extra.value, ...res.list]
    loadedPage.value += 1
  } catch (e) {
    // 加载更多失败不清空已看内容，只在按钮上方给可重试的提示
    loadMoreError.value = e instanceof BizError ? e.message : '加载更多失败，请稍后重试'
  } finally {
    loadingMore.value = false
  }
}
</script>

<style scoped>
.masthead {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--sp-24);
  padding: 6px 0 20px;
  margin-bottom: var(--sp-16);
  border-bottom: 1px solid var(--c-line-soft);
}

.masthead-eyebrow {
  font-size: 12px;
  font-weight: 500;
  color: var(--c-primary-d);
  margin-bottom: 6px;
}

.masthead h1 {
  font-size: clamp(22px, 1.5vw + 12px, 28px);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.25;
  color: var(--c-ink-900);
  margin-bottom: 8px;
}

.masthead-meta {
  font-size: 13px;
  color: var(--c-ink-500);
}

.masthead-meta b {
  color: var(--c-ink-900);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.hero-cta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 20px;
  flex: none;
  border-radius: var(--r-pill);
  background: linear-gradient(180deg, #338655 0%, #276e45 100%);
  color: var(--c-white);
  font-size: 13.5px;
  font-weight: 600;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 2px 8px rgba(34, 94, 59, 0.24);
  transition:
    transform var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}

.hero-cta:hover {
  transform: translateY(-1px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 6px 16px rgba(34, 94, 59, 0.28);
  text-decoration: none;
}

.hero-cta:active {
  transform: scale(0.98);
}

.filters {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  padding: 16px 20px;
}

.frow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-8);
}

.frow + .frow {
  margin-top: var(--sp-12);
  padding-top: var(--sp-12);
  border-top: 1px solid var(--c-line-soft);
}

.k {
  width: 38px;
  flex: none;
  color: var(--c-ink-400);
  font-size: var(--fs-12);
  font-weight: 500;
}

.k-inline {
  width: auto;
  margin-left: var(--sp-8);
}

.chip {
  height: 30px;
  padding: 0 13px;
  border: 1px solid var(--c-line);
  border-radius: var(--r-pill);
  background: var(--c-white);
  color: var(--c-ink-600);
  font-size: var(--fs-12);
  font-weight: 500;
  white-space: nowrap;
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    border-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease);
}

.chip:hover {
  border-color: rgba(47, 125, 79, 0.45);
  color: var(--c-primary-d);
  background: var(--c-bg-soft);
}

.chip.on {
  background: var(--c-primary);
  border-color: var(--c-primary);
  color: var(--c-white);
  font-weight: 600;
}

/* 多选成色用浅底，避免和"品类单选"的实心选中混淆 */
.chip.multi.on {
  background: var(--c-primary-s);
  border-color: var(--c-primary-300);
  color: var(--c-primary-d);
}

.select {
  height: 34px;
  min-width: 196px;
  padding: 0 var(--sp-12);
  border: 1px solid var(--c-line);
  border-radius: 10px;
  background: var(--c-bg-soft);
  color: var(--c-ink-800);
  font-size: var(--fs-12);
  font-weight: 500;
}

.select:focus {
  outline: none;
  background: var(--c-white);
  border-color: var(--c-primary);
  box-shadow: var(--focus-ring);
}

.switch {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-8);
  margin-left: var(--sp-8);
  color: var(--c-ink-700);
  font-size: var(--fs-12);
  font-weight: 500;
  cursor: pointer;
  user-select: none;
}

.switch input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.track {
  width: 36px;
  height: 20px;
  border-radius: var(--r-pill);
  background: var(--c-ink-200);
  display: inline-flex;
  align-items: center;
  padding: 2px;
  transition: background-color var(--dur-fast) var(--dur-ease);
}

.thumb {
  width: 16px;
  height: 16px;
  border-radius: var(--r-pill);
  background: var(--c-white);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
  transition: transform var(--dur-fast) var(--dur-ease);
}

.switch input:checked + .track {
  background: var(--c-primary);
}

.switch input:checked + .track .thumb {
  transform: translateX(16px);
}

.switch input:focus-visible + .track {
  outline: 2px solid var(--c-primary);
  outline-offset: 2px;
}

.search {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 4px 0 12px;
  border: 1px solid var(--c-line);
  border-radius: var(--r-pill);
  background: var(--c-bg-soft);
  width: 288px;
  transition:
    border-color var(--dur-fast) var(--dur-ease),
    background-color var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}

.search:focus-within {
  background: var(--c-white);
  border-color: var(--c-primary);
  box-shadow: var(--focus-ring);
}

.search-ico {
  width: 15px;
  height: 15px;
  flex: none;
  color: var(--c-ink-400);
}

.search input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  font-size: var(--fs-12);
  color: var(--c-ink-900);
}

.search input:focus {
  outline: none;
}

.search input::placeholder {
  color: var(--c-ink-300);
}

.search button {
  height: 28px;
  padding: 0 12px;
  flex: none;
  border-radius: var(--r-pill);
  background: var(--c-ink-100);
  color: var(--c-ink-800);
  font-size: var(--fs-12);
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color var(--dur-fast) var(--dur-ease);
}

.search button:hover {
  background: var(--c-ink-200);
}

.rhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-16);
  margin: var(--sp-24) 0 var(--sp-16);
}

.cnt {
  color: var(--c-ink-600);
  font-size: var(--fs-12);
}

.cnt b {
  color: var(--c-ink-900);
  font-size: var(--fs-16);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.sorts {
  display: inline-flex;
  padding: 3px;
  border-radius: var(--r-pill);
  background: var(--c-ink-100);
  gap: 2px;
  flex-wrap: wrap;
}

.sort {
  padding: 5px 12px;
  border-radius: var(--r-pill);
  color: var(--c-ink-600);
  font-size: var(--fs-12);
  font-weight: 500;
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}

.sort:hover {
  color: var(--c-ink-900);
}

.sort.on {
  background: var(--c-white);
  color: var(--c-primary-d);
  font-weight: 600;
  box-shadow: var(--sh-1);
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.grid-item {
  display: flex;
  min-width: 0;
}

.grid-item > * {
  flex: 1;
  min-width: 0;
}

.more {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-8);
  margin: var(--sp-24) 0 var(--sp-8);
}

.more-error {
  color: var(--c-danger);
  font-size: var(--fs-12);
}

/* 首屏骨架：高度对齐运营位、筛选条与结果头，加载完成不推动页面 */
.sk-page {
  display: flex;
  flex-direction: column;
  gap: var(--sp-16);
}

.sk-masthead,
.sk-filters,
.sk-rhead {
  background: linear-gradient(
    90deg,
    var(--c-ink-100) 25%,
    var(--c-bg-soft) 37%,
    var(--c-ink-100) 63%
  );
  background-size: 400% 100%;
  animation: sk-shimmer calc(var(--dur-slow) * 3.5) ease-in-out infinite;
}

.sk-masthead {
  height: 86px;
  border-radius: var(--r-12);
}

.sk-filters {
  height: 108px;
  border-radius: var(--r-8);
}

.sk-rhead {
  width: 30%;
  height: 16px;
  border-radius: var(--r-4);
}

.sk-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

@keyframes sk-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}

/* 断点与 AsyncState 的骨架网格保持一致：加载完成后列数不变，才叫不跳版 */
@media (max-width: 1100px) {
  .grid,
  .sk-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1023px) {
  .grid,
  .sk-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--sp-12);
  }

  .masthead {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--sp-16);
  }

  .search {
    width: 100%;
    margin-left: 0;
  }

  .rhead {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--sp-8);
  }
}

@media (max-width: 767px) {
  .chip {
    height: 36px;
    padding: 0 14px;
  }

  .sort {
    padding: 8px 14px;
  }
}

@media (max-width: 600px) {
  .grid,
  .sk-grid {
    grid-template-columns: 1fr;
  }
}
</style>
