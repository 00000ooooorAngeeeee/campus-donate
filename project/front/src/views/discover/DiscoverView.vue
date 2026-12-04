<template>
  <SiteHeader />

  <PageContainer>
    <!-- 运营位：数据取自列表接口的聚合字段，不是写死文案（倒计时除外） -->
    <section class="banner">
      <div>
        <h2>毕业季 · 让闲置继续发光</h2>
        <p>
          本学期已流转 <b>{{ summary ? summary.circulatedPieces : '—' }}</b> 件物品，累计减少
          <b>{{ summary ? summary.co2SavedKg : '—' }}</b> kg 碳排放
          <span class="cd">距离毕业还有 <b>{{ DAYS_TO_GRADUATION }}</b> 天</span>
        </p>
      </div>
    </section>

    <section class="filters" aria-label="筛选条件">
      <div class="frow">
        <span class="k">品类</span>
        <button type="button" class="chip" :class="{ on: !currentCategoryId }" @click="selectCategory(undefined)">
          全部
        </button>
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="chip"
          :class="{ on: currentCategoryId === c.id }"
          @click="selectCategory(c.id)"
        >
          {{ c.name }}
        </button>
      </div>

      <div class="frow">
        <span class="k">驿站</span>
        <select class="select" :value="currentStationId ?? 0" aria-label="驿站" @change="onStationChange">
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
          <input
            v-model="searchText"
            type="search"
            placeholder="搜索物品名称或描述"
            aria-label="搜索物品名称或描述"
            maxlength="40"
          />
          <button type="submit" aria-label="搜索">→</button>
        </form>
      </div>
    </section>

    <div class="rhead">
      <div class="cnt">共 <b>{{ data ? total : '—' }}</b> 件在架物品</div>
      <div class="sorts" role="group" aria-label="排序方式">
        <button
          v-for="s in SORT_OPTIONS"
          :key="s.value"
          type="button"
          class="sort"
          :class="{ on: currentSort === s.value }"
          @click="selectSort(s.value)"
        >
          {{ s.label }}
        </button>
      </div>
    </div>

    <!-- 四态收口：切换筛选时只有骨架屏，不出现空白闪烁 -->
    <AsyncState :loading="loading" :error="error" :empty="list.length === 0" @retry="refresh">
      <div class="grid">
        <ItemCard v-for="item in list" :key="item.id" :item="item" />
      </div>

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
import ItemCard from '@/components/business/ItemCard.vue'
import { fetchDiscoverItems } from '@/api/items'
import { useRequest } from '@/composables/useRequest'
import { BizError, type Condition, type DiscoverItem, type DiscoverSort } from '@/types'

const PAGE_SIZE = 12
// 离校倒计时先读常量；接配置接口时只改这一处
const DAYS_TO_GRADUATION = 12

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
const categories = computed(() => data.value?.categories ?? [])
const stations = computed(() => data.value?.stations ?? [])
const summary = computed(() => data.value?.summary ?? null)
const hasMore = computed(() => list.value.length < total.value)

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
.banner {
  background: var(--c-primary-100);
  border-radius: var(--r-8);
  padding: var(--sp-24) var(--sp-32);
  margin-bottom: var(--sp-16);
}

.banner h2 {
  font-size: var(--fs-20);
  font-weight: 600;
  letter-spacing: 0.3px;
  margin-bottom: var(--sp-8);
}

.banner p {
  color: var(--c-ink-600);
  font-size: var(--fs-12);
}

.banner b {
  color: var(--c-ink-800);
  font-size: var(--fs-14);
  font-variant-numeric: tabular-nums;
}

.cd {
  display: inline-flex;
  align-items: baseline;
  gap: var(--sp-4);
  margin-left: var(--sp-12);
  color: var(--c-accent);
  font-weight: 600;
}

.cd b {
  color: var(--c-accent);
  font-size: var(--fs-16);
}

.filters {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  padding: var(--sp-12) var(--sp-16);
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
  border-top: 1px dashed var(--c-line-soft);
}

.k {
  width: 40px;
  flex: none;
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.k-inline {
  width: auto;
  margin-left: var(--sp-8);
}

.chip {
  height: 26px;
  padding: 0 var(--sp-12);
  border: 1px solid var(--c-line);
  border-radius: var(--r-pill);
  background: var(--c-white);
  color: var(--c-ink-600);
  font-size: var(--fs-12);
  white-space: nowrap;
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    border-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease);
}

.chip:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
}

.chip.on {
  background: var(--c-primary);
  border-color: var(--c-primary);
  color: var(--c-white);
  font-weight: 500;
}

/* 多选成色用浅底，避免和"品类单选"的实心选中混淆 */
.chip.multi.on {
  background: var(--c-primary-s);
  border-color: var(--c-primary-300);
  color: var(--c-primary-d);
}

.select {
  height: 30px;
  min-width: 190px;
  padding: 0 var(--sp-8);
  border: 1px solid var(--c-line);
  border-radius: var(--r-4);
  background: var(--c-white);
  color: var(--c-ink-600);
  font-size: var(--fs-12);
}

.select:focus {
  border-color: var(--c-primary);
}

.switch {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-8);
  margin-left: var(--sp-8);
  color: var(--c-ink-600);
  font-size: var(--fs-12);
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
  width: 30px;
  height: 17px;
  border-radius: var(--r-pill);
  background: var(--c-line);
  display: inline-flex;
  align-items: center;
  padding: 2px;
  transition: background-color var(--dur-fast) var(--dur-ease);
}

.thumb {
  width: 13px;
  height: 13px;
  border-radius: var(--r-pill);
  background: var(--c-white);
  transition: transform var(--dur-fast) var(--dur-ease);
}

.switch input:checked + .track {
  background: var(--c-primary);
}

.switch input:checked + .track .thumb {
  transform: translateX(13px);
}

.switch input:focus-visible + .track {
  outline: 2px solid var(--c-primary);
  outline-offset: 2px;
}

.search {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  height: 30px;
  padding: 0 var(--sp-4) 0 var(--sp-12);
  border: 1px solid var(--c-line);
  border-radius: var(--r-pill);
  background: var(--c-white);
  width: 280px;
}

.search:focus-within {
  border-color: var(--c-primary);
}

.search input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-size: var(--fs-12);
  color: var(--c-ink-800);
}

.search input::placeholder {
  color: var(--c-ink-300);
}

.search button {
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: var(--r-pill);
  background: var(--c-primary);
  color: var(--c-white);
  font-size: var(--fs-12);
  display: flex;
  align-items: center;
  justify-content: center;
}

.rhead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-16);
  margin: var(--sp-24) 0 var(--sp-12);
}

.cnt {
  color: var(--c-ink-600);
  font-size: var(--fs-12);
}

.cnt b {
  color: var(--c-ink-800);
  font-size: var(--fs-16);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.sorts {
  display: flex;
  gap: var(--sp-16);
  flex-wrap: wrap;
}

.sort {
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.sort:hover {
  color: var(--c-primary);
}

.sort.on {
  color: var(--c-primary);
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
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

/* 断点与 AsyncState 的骨架网格保持一致：加载完成后列数不变，才叫不跳版 */
@media (max-width: 1100px) {
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 820px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--sp-12);
  }

  .banner {
    padding: var(--sp-16);
  }

  .search {
    width: 100%;
    margin-left: 0;
  }

  .rhead {
    flex-direction: column;
    gap: var(--sp-8);
  }
}
</style>
