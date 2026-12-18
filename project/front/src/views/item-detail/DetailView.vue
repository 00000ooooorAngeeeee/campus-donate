<template>
  <SiteHeader />

  <PageContainer>
    <!-- 详情页也有加载/失败态：断网时不至于出现空白页 -->
    <AsyncState :loading="loading" :error="error" @retry="refresh">
      <template #skeleton>
        <div class="sk-detail" aria-hidden="true">
          <div class="sk-hero" />
          <div>
            <div class="sk-line w-70" />
            <div class="sk-line w-40" />
            <div class="sk-box" />
            <div class="sk-box sk-box-sm" />
          </div>
        </div>
      </template>

      <template #error="{ message }">
        <EmptyState
          v-if="errorCode === 2001"
          icon="404"
          title="物品不存在"
          :description="message"
          action-text="返回发现"
          @action="router.push('/discover')"
        />
        <ErrorState v-else :message="message" @retry="refresh" />
      </template>

      <template v-if="detail">
        <nav class="crumb" aria-label="面包屑">
          <RouterLink to="/discover">发现</RouterLink>
          <span aria-hidden="true">/</span>
          <RouterLink :to="{ path: '/discover', query: { categoryId: detail.category.id } }">
            {{ detail.category.name }}
          </RouterLink>
          <span aria-hidden="true">/</span>
          <b>{{ detail.title }}</b>
        </nav>

        <section class="detail">
          <div class="gallery">
            <BlurUpImage
              v-if="galleryImages.length"
              :src="`/uploads/${galleryImages[activeImage] ?? galleryImages[0]}`"
              :alt="detail.title"
              ratio="4 / 3"
              eager
            />
            <div v-else class="main-img" role="img" aria-label="物品照片，暂未上传">
              图片占位 · 主图 {{ activeImage + 1 }}（4:3）
            </div>

            <div class="thumbs">
              <template v-if="galleryImages.length">
                <button
                  v-for="(image, index) in galleryImages"
                  :key="image"
                  type="button"
                  class="thumb"
                  :class="{ on: activeImage === index }"
                  :aria-label="`查看第 ${index + 1} 张图片`"
                  @click="activeImage = index"
                >
                  <BlurUpImage
                    :src="`/uploads/${image}`"
                    :alt="`${detail.title} 第 ${index + 1} 张`"
                    ratio="1 / 1"
                  />
                </button>
              </template>
              <template v-else>
                <button
                  v-for="i in GALLERY_SIZE"
                  :key="i"
                  type="button"
                  class="thumb"
                  :class="{ on: activeImage === i - 1 }"
                  :aria-label="`查看第 ${i} 张图片`"
                  @click="activeImage = i - 1"
                >
                  {{ i }}
                </button>
              </template>
            </div>
          </div>

          <div class="info">
            <h1>{{ detail.title }}</h1>

            <div class="tags">
              <AppTag>{{ detail.category.name }}</AppTag>
              <AppTag :variant="CONDITION_VARIANT[detail.condition]">
                成色 · {{ CONDITION_TEXT[detail.condition] }}
              </AppTag>
              <AppTag :variant="statusVariant">{{ ITEM_STATUS_TEXT[detail.status] }}</AppTag>
              <AppTag>减碳 ≈ {{ detail.co2SavedKg }} kg</AppTag>
            </div>

            <!-- 余量三段：可领 / 已预约 / 已领走，宽度按总量占比渲染 -->
            <div class="qbox" :class="{ empty: detail.available === 0 }">
              <div class="qtop">
                <div class="qbig">
                  <b>{{ detail.available }}</b> 件可领
                </div>
                <div class="qof">本批次共 {{ detail.totalQty }} 件</div>
              </div>
              <div
                class="qbar"
                role="img"
                :aria-label="`可领 ${detail.available} 件，已预约 ${detail.reservedQty} 件，已领走 ${detail.collectedQty} 件`"
              >
                <i class="seg available" :style="{ width: stock.available + '%' }" />
                <i class="seg reserved" :style="{ width: stock.reserved + '%' }" />
                <i class="seg collected" :style="{ width: stock.collected + '%' }" />
              </div>
              <div class="legend">
                <span><i class="sw sw-available" />可领 {{ detail.available }}</span>
                <span><i class="sw sw-reserved" />已预约 {{ detail.reservedQty }}</span>
                <span><i class="sw sw-collected" />已领走 {{ detail.collectedQty }}</span>
              </div>
            </div>

            <div class="station">
              <div class="station-ico" aria-hidden="true">驿</div>
              <div class="station-tx">
                <b>{{ detail.station.name }}</b>
                <span>{{ detail.station.address }}</span>
                <span>营业时间：{{ detail.station.openHours }}</span>
                <span>领取方式：凭 8 位领取码到驿站，由工作人员核销后领取</span>
              </div>
            </div>

            <div class="buyrow">
              <div class="stepper">
                <button
                  type="button"
                  aria-label="减少数量"
                  :disabled="qty <= 1 || maxQty === 0"
                  @click="decQty"
                >
                  −
                </button>
                <span class="v" aria-live="polite">{{ qty }}</span>
                <button
                  type="button"
                  aria-label="增加数量"
                  :disabled="qty >= maxQty || maxQty === 0"
                  @click="incQty"
                >
                  ＋
                </button>
              </div>
              <div class="buy-btn">
                <AppButton
                  size="lg"
                  :block="true"
                  :loading="submitting"
                  :disabled="buttonDisabled"
                  @click="reserve"
                >
                  {{ buttonText }}
                </AppButton>
              </div>
              <button
                v-if="detail.status === 'ON_SHELF'"
                type="button"
                class="watch-btn"
                :class="{ on: detail.watched }"
                :disabled="watching"
                @click="toggleWatch"
              >
                <span aria-hidden="true">{{ detail.watched ? '★' : '☆' }}</span>
                <span>{{ detail.watched ? '已收藏' : '收藏关注' }}</span>
                <span v-if="(detail.watchCount ?? 0) > 0" class="watch-cnt">
                  ({{ detail.watchCount }})
                </span>
              </button>
            </div>
            <div v-if="detail.status === 'ON_SHELF' && detail.available === 0" class="watch-tip">
              该物品已被其他同学预约锁单。点击「收藏关注」后，若对方取消或超时释放余量、或最终被领走，系统会第一时间在顶栏通知你。
            </div>
            <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>

            <div class="reserve-note">
              <span>最多可选 {{ maxQty }} 件</span>
              <span>{{ detail.policy.ttlDays }} 天内到驿站领取，超时自动释放</span>
              <span>最多同时持有 {{ detail.policy.maxPending }} 个未领取预约</span>
            </div>

            <div class="meta-row">
              <div>捐赠人 <b>某同学（已脱敏）</b></div>
              <div>
                提交时间 <b>{{ formatDateTime(detail.submittedAt) }}</b>
              </div>
              <div v-if="detail.shelfAt">
                入库时间 <b>{{ formatDateTime(detail.shelfAt) }}</b>
              </div>
            </div>
          </div>
        </section>

        <section class="lower">
          <div class="card">
            <div class="card-hd"><h3>物品描述</h3></div>
            <p class="desc">{{ detail.description }}</p>
          </div>

          <div class="card">
            <div class="card-hd">
              <h3>流转履历</h3>
              <span class="hd-sub">每一步都有记录，可追溯操作角色</span>
            </div>
            <div class="timeline-wrap">
              <Timeline :nodes="timelineNodes" />
            </div>
          </div>
        </section>
      </template>
    </AsyncState>

    <!-- 预约成功卡片：原生 dialog 自带焦点锁定与 Esc 关闭，键盘用户不会被弹窗困住 -->
    <Teleport to="body">
      <dialog
        ref="successDialog"
        class="success-dialog"
        aria-labelledby="reserve-success-title"
        @keydown="onSuccessKeydown"
        @cancel.prevent="success = null"
        @click.self="success = null"
      >
        <div v-if="success" class="code-card">
          <div class="ok-badge" aria-hidden="true">✓</div>
          <h3 id="reserve-success-title">预约成功</h3>
          <p class="code-lead">请在到期前到驿站出示领取码</p>
          <div class="code">{{ success.code }}</div>
          <dl class="code-meta">
            <div>
              <dt>领取数量</dt>
              <dd>{{ success.qty }} 件</dd>
            </div>
            <div>
              <dt>到期时间</dt>
              <dd>{{ formatDateTime(success.expireAt) }}</dd>
            </div>
            <div>
              <dt>领取驿站</dt>
              <dd>{{ detail?.station.name }}<br />{{ detail?.station.address }}</dd>
            </div>
          </dl>
          <div class="code-acts">
            <AppButton variant="ghost" @click="goRecords">我的记录</AppButton>
            <AppButton @click="success = null">知道了</AppButton>
          </div>
        </div>
      </dialog>
    </Teleport>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dayjs from 'dayjs'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import PageContainer from '@/components/layout/PageContainer.vue'
import AsyncState from '@/components/base/AsyncState.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import AppTag from '@/components/base/AppTag.vue'
import AppButton from '@/components/base/AppButton.vue'
import BlurUpImage from '@/components/base/BlurUpImage.vue'
import Timeline from '@/components/business/Timeline.vue'
import { createReservation, fetchItemDetail, unwatchItem, watchItem } from '@/api/items'
import { useDialogFocus } from '@/composables/useDialogFocus'
import { useRequest } from '@/composables/useRequest'
import { useToast } from '@/composables/useToast'
import { useUserStore } from '@/stores/user'
import {
  BizError,
  CONDITION_TEXT,
  ITEM_STATUS_TEXT,
  type Condition,
  type ItemDetail,
  type ReservationCreated,
} from '@/types'

// 演示阶段统一 4 张占位图：图片上传接入后换成 item.images 即可
const GALLERY_SIZE = 4
// 单次预约上限与后端 reserveSchema 的 20 件保持一致
const MAX_PER_RESERVE = 20

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { showToast } = useToast()

const id = Number(route.params.id)
const { data, loading, error, errorCode, refresh } = useRequest(() => fetchItemDetail(id))

// data 是只读请求结果；页面另存一份可变副本，用于预约成功后立即扣减余量
const detail = ref<ItemDetail | null>(null)
watch(
  data,
  (value) => {
    if (value) detail.value = value
  },
  { immediate: true },
)

const activeImage = ref(0)
// 有真实图片就用 blur-up 图集；没有则保留 4 个占位槽，保持演示完整
const galleryImages = computed(() => detail.value?.images ?? [])
const qty = ref(1)
const submitting = ref(false)
const watching = ref(false)
const actionError = ref('')
const success = ref<ReservationCreated | null>(null)
const successDialog = ref<HTMLDialogElement | null>(null)
// 提交期间按钮会 disabled，焦点会被浏览器丢到 body；预约前先记下触发元素
const reserveTrigger = ref<HTMLElement | null>(null)

// showModal 打开后焦点锁在弹窗内、Esc 关闭、关闭后焦点回到触发按钮，
// 浏览器缺的那部分（Tab 跑到地址栏、焦点落回 body）由 useDialogFocus 补齐
const { onKeydown: onSuccessKeydown } = useDialogFocus(
  successDialog,
  computed(() => success.value !== null),
  () => reserveTrigger.value,
)

const maxQty = computed(() => Math.min(detail.value?.available ?? 0, MAX_PER_RESERVE))

// 余量被他人抢走或预约后，把步进值收回合法区间
watch(maxQty, (max) => {
  if (max === 0) {
    qty.value = 1
    return
  }
  if (qty.value > max) qty.value = max
  if (qty.value < 1) qty.value = 1
})

const stock = computed(() => {
  const item = detail.value
  if (!item || item.totalQty <= 0) return { available: 0, reserved: 0, collected: 0 }
  const pct = (n: number) => Math.min(100, Math.max(0, (n / item.totalQty) * 100))
  return {
    available: pct(item.available),
    reserved: pct(item.reservedQty),
    collected: pct(item.collectedQty),
  }
})

const CONDITION_VARIANT: Record<Condition, 'success' | 'primary' | 'neutral'> = {
  NEW: 'success',
  GOOD: 'primary',
  USABLE: 'neutral',
}

const statusVariant = computed<'primary' | 'warning' | 'neutral'>(() => {
  const status = detail.value?.status
  if (status === 'ON_SHELF') return 'primary'
  if (status === 'PENDING' || status === 'REJECTED') return 'warning'
  return 'neutral'
})

const buttonText = computed(() => {
  const item = detail.value
  if (!item) return '立即预约'
  // 物品本身不可领时，优先级高于登录态：显示原因而不是诱导登录
  if (item.available === 0) return '已约满'
  if (item.status !== 'ON_SHELF') return item.status === 'OFFLINE' ? '已下架' : '暂不可预约'
  if (!userStore.isLogin) return '登录后预约'
  return '立即预约'
})

const buttonDisabled = computed(() => {
  const item = detail.value
  if (!item) return true
  return submitting.value || item.available === 0 || item.status !== 'ON_SHELF'
})

interface TimelineNode {
  key: string
  title: string
  meta?: string
  time?: string
  note?: string
  state: 'done' | 'current' | 'future'
}

const timelineNodes = computed<TimelineNode[]>(() => {
  const item = detail.value
  if (!item) return []

  const nodes: TimelineNode[] = item.logs.map((log, index) => ({
    key: `log-${index}`,
    title: log.qty && log.qty > 0 ? `${log.actionLabel} ${log.qty} 件` : log.actionLabel,
    meta: log.operatorName,
    time: dayjs(log.createdAt).format('MM-DD HH:mm'),
    // 驳回原因、数量修正差额都在备注里，是履历最需要被看到的信息
    note: log.note ?? undefined,
    state: 'done',
  }))

  // 当前节点：在架为"进行中"空心点，终态并入已完成
  nodes.push({
    key: 'current',
    title: item.status === 'ON_SHELF' ? '当前在架' : ITEM_STATUS_TEXT[item.status],
    meta: `剩余 ${item.available} 件`,
    state: item.status === 'ON_SHELF' ? 'current' : 'done',
  })

  // 未来节点：在架批次的下一站是"领完完结"，灰色点提示流程尚未走完
  if (item.status === 'ON_SHELF') {
    nodes.push({
      key: 'future',
      title: '领完即完结',
      meta: '全部核销后批次自动完结',
      state: 'future',
    })
  }
  return nodes
})

function formatDateTime(value: string): string {
  return dayjs(value).format('YYYY-MM-DD HH:mm')
}

function decQty(): void {
  if (qty.value > 1) qty.value -= 1
}

function incQty(): void {
  // disabled 只是视觉兜底，真正的上限判断仍写在事件里
  if (qty.value < maxQty.value) qty.value += 1
}

/** 失败后用最新详情纠正页面上的余量与状态，但不触发整页骨架屏 */
async function syncDetail(): Promise<void> {
  try {
    detail.value = await fetchItemDetail(id)
  } catch {
    // 同步失败不覆盖已有提示文案，用户可手动重试
  }
}

async function reserve(): Promise<void> {
  const item = detail.value
  if (!item || submitting.value) return
  if (!userStore.isLogin) {
    void router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  if (item.available === 0 || item.status !== 'ON_SHELF') return

  reserveTrigger.value =
    document.activeElement instanceof HTMLElement ? document.activeElement : null
  submitting.value = true
  actionError.value = ''
  try {
    const created = await createReservation(item.id, qty.value)
    // 服务端返回占用后的余量：立即回写，用户不用刷新就能看到数字变小
    detail.value = {
      ...item,
      available: created.available,
      reservedQty: item.reservedQty + created.qty,
    }
    success.value = created
  } catch (e) {
    if (e instanceof BizError) {
      if (e.code === 1002) {
        void router.push({ path: '/login', query: { redirect: route.fullPath } })
        return
      }
      actionError.value = e.message
      // 3001 余量不足 / 3002 状态已变：本地数据已经过时，静默同步最新详情
      if (e.code === 3001) {
        showToast('余量不足，已被他人预约', 'warning', '页面已为你刷新最新余量，请重新选择数量。')
        void syncDetail()
      } else if (e.code === 3002) {
        void syncDetail()
      }
    } else {
      actionError.value = '网络异常，请检查连接后重试'
    }
  } finally {
    submitting.value = false
  }
}

function goRecords(): void {
  success.value = null
  void router.push('/my/records')
}

async function toggleWatch(): Promise<void> {
  const item = detail.value
  if (!item || watching.value) return
  if (!userStore.isLogin) {
    void router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  watching.value = true
  try {
    const res = item.watched ? await unwatchItem(item.id) : await watchItem(item.id)
    detail.value = {
      ...item,
      watched: res.watched,
      watchCount: res.watchCount,
    }
    showToast(
      res.watched ? '已加入收藏关注' : '已取消收藏',
      'success',
      res.watched ? '物品释放余量或被领走时，顶栏会第一时间通知你。' : undefined,
    )
  } catch (e) {
    if (e instanceof BizError && e.code === 1002) {
      void router.push({ path: '/login', query: { redirect: route.fullPath } })
      return
    }
    showToast('操作失败', 'error', e instanceof BizError ? e.message : '网络异常，请重试')
  } finally {
    watching.value = false
  }
}
</script>

<style scoped>
.crumb {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-4);
  margin-bottom: var(--sp-12);
  font-size: var(--fs-12);
  color: var(--c-ink-400);
}

.crumb a {
  color: var(--c-ink-400);
}

.crumb a:hover {
  color: var(--c-primary);
}

.crumb b {
  color: var(--c-ink-600);
  font-weight: 400;
}

.detail {
  display: grid;
  grid-template-columns: 460px minmax(0, 1fr);
  gap: 44px;
  align-items: start;
}

.main-img {
  aspect-ratio: 4 / 3;
  border: 1px solid var(--c-line-soft);
  border-radius: var(--r-8);
  background: var(--c-bg-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--c-ink-300);
  font-size: var(--fs-12);
  letter-spacing: 1px;
}

.thumbs {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  /* 375 下四张缩略图刚好贴边，允许换行避免挤出横向滚动 */
  flex-wrap: wrap;
}

.thumb {
  width: 78px;
  height: 78px;
  padding: 0;
  border: 1px solid var(--c-line);
  border-radius: var(--r-4);
  background: var(--c-bg-soft);
  color: var(--c-ink-300);
  font-size: var(--fs-12);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: border-color var(--dur-fast) var(--dur-ease);
}

.thumb:hover {
  border-color: var(--c-primary-300);
}

.thumb.on {
  border: 2px solid var(--c-primary);
  background: var(--c-primary-100);
  color: var(--c-primary-d);
}

.info {
  min-width: 0;
}

.info h1 {
  margin-bottom: var(--sp-12);
  /* 1280 下 24px，窄屏最低 20px，长标题不把右侧信息挤出去 */
  font-size: clamp(20px, 1vw + 12px, 24px);
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.2px;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-8);
  margin-bottom: var(--sp-16);
}

.qbox {
  background: var(--c-bg-soft);
  border: 1px solid var(--c-line-soft);
  border-radius: var(--r-8);
  padding: var(--sp-16);
  margin-bottom: var(--sp-16);
}

.qtop {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: var(--sp-8);
}

.qbig {
  font-size: var(--fs-14);
  color: var(--c-ink-600);
}

.qbig b {
  margin-right: 2px;
  font-size: var(--fs-24);
  font-weight: 600;
  color: var(--c-primary-d);
  font-variant-numeric: tabular-nums;
}

.qbox.empty .qbig b {
  color: var(--c-ink-400);
}

.qof {
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.qbar {
  display: flex;
  height: 6px;
  border-radius: var(--r-pill);
  background: var(--c-ink-100);
  overflow: hidden;
}

.seg {
  display: block;
  height: 100%;
}

.seg.available {
  background: var(--c-primary);
}

.seg.reserved {
  background: var(--c-ink-300);
}

.seg.collected {
  background: var(--c-ink-200);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-16);
  margin-top: var(--sp-8);
  font-size: var(--fs-12);
  color: var(--c-ink-400);
}

.legend span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.sw {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  display: inline-block;
}

.sw-available {
  background: var(--c-primary);
}

.sw-reserved {
  background: var(--c-ink-300);
}

.sw-collected {
  background: var(--c-ink-200);
}

.station {
  display: flex;
  gap: var(--sp-12);
  padding: var(--sp-12) var(--sp-16);
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  margin-bottom: var(--sp-16);
}

.station-ico {
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: var(--r-8);
  background: var(--c-primary-100);
  color: var(--c-primary-d);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-14);
}

.station-tx b {
  display: block;
  margin-bottom: 2px;
  font-size: var(--fs-14);
}

.station-tx span {
  display: block;
  color: var(--c-ink-400);
  font-size: var(--fs-12);
  line-height: 1.7;
}

.buyrow {
  display: flex;
  align-items: center;
  gap: var(--sp-12);
}

.stepper {
  display: flex;
  align-items: center;
  height: 42px;
  flex: none;
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  overflow: hidden;
  background: var(--c-white);
}

.stepper button {
  width: 38px;
  height: 100%;
  background: var(--c-bg-soft);
  color: var(--c-ink-600);
  font-size: var(--fs-16);
}

.stepper button:disabled {
  color: var(--c-ink-200);
  cursor: not-allowed;
}

.stepper .v {
  width: 52px;
  text-align: center;
  font-size: var(--fs-14);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.buy-btn {
  flex: 1;
  min-width: 0;
}

.watch-btn {
  height: 44px;
  padding: 0 var(--sp-16);
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  background: var(--c-white);
  color: var(--c-ink-700);
  font-size: var(--fs-13, 13px);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  white-space: nowrap;
  transition:
    border-color var(--dur-fast) var(--dur-ease),
    background var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease);
}

.watch-btn:hover:not(:disabled) {
  border-color: var(--c-accent);
  color: var(--c-accent-d);
}

.watch-btn.on {
  border-color: var(--c-accent);
  background: #fdf6f0;
  color: var(--c-accent-d);
  font-weight: 600;
}

.watch-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.watch-cnt {
  font-size: var(--fs-12);
  opacity: 0.85;
}

.watch-tip {
  margin-top: var(--sp-12);
  padding: var(--sp-10, 10px) var(--sp-12);
  border: 1px solid #f2d4ba;
  border-radius: var(--r-8);
  background: #fdf8f3;
  color: var(--c-accent-d);
  font-size: var(--fs-12);
  line-height: 1.6;
}

.action-error {
  margin-top: var(--sp-8);
  color: var(--c-danger);
  font-size: var(--fs-12);
}

.reserve-note {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-12);
  margin-top: var(--sp-8);
  font-size: var(--fs-12);
  color: var(--c-ink-400);
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-24);
  margin-top: var(--sp-24);
  padding-top: var(--sp-16);
  border-top: 1px dashed var(--c-line-soft);
  font-size: var(--fs-12);
  color: var(--c-ink-400);
}

.meta-row b {
  color: var(--c-ink-600);
  font-weight: 500;
}

.lower {
  display: grid;
  grid-template-columns: 460px minmax(0, 1fr);
  gap: var(--sp-24);
  margin-top: var(--sp-24);
}

.card {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  overflow: hidden;
}

.card-hd {
  display: flex;
  align-items: baseline;
  gap: var(--sp-8);
  padding: var(--sp-12) var(--sp-16);
  border-bottom: 1px solid var(--c-line-soft);
}

.card-hd h3 {
  font-size: var(--fs-14);
  font-weight: 600;
}

.hd-sub {
  color: var(--c-ink-300);
  font-size: var(--fs-12);
}

.desc {
  padding: var(--sp-16);
  font-size: var(--fs-14);
  line-height: 1.9;
  color: var(--c-ink-700);
  white-space: pre-wrap;
}

.timeline-wrap {
  padding: var(--sp-16);
}

/* 骨架与真实版式同列宽，加载完成不跳版 */
.sk-detail {
  display: grid;
  grid-template-columns: 460px minmax(0, 1fr);
  gap: 44px;
}

.sk-hero {
  aspect-ratio: 4 / 3;
  border-radius: var(--r-8);
}

.sk-line {
  height: 14px;
  border-radius: var(--r-4);
  margin-bottom: var(--sp-12);
}

.w-70 {
  width: 70%;
}

.w-40 {
  width: 40%;
}

.sk-box {
  height: 96px;
  border-radius: var(--r-8);
  margin-top: var(--sp-16);
}

.sk-box-sm {
  height: 56px;
}

.sk-hero,
.sk-line,
.sk-box {
  background: var(--c-ink-100);
  animation: sk-pulse calc(var(--dur-slow) * 3) ease-in-out infinite;
}

@keyframes sk-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}

.success-dialog {
  margin: auto;
  padding: 0;
  border: none;
  background: transparent;
  max-width: none;
  max-height: none;
}

.success-dialog::backdrop {
  background: var(--c-mask);
}

.code-card {
  width: min(380px, 100%);
  background: var(--c-white);
  border-radius: var(--r-12);
  box-shadow: var(--sh-3);
  padding: var(--sp-24);
  text-align: center;
  animation: card-pop var(--dur-slow) var(--dur-ease);
}

@keyframes card-pop {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.ok-badge {
  width: 36px;
  height: 36px;
  margin: 0 auto var(--sp-8);
  border-radius: var(--r-pill);
  background: var(--c-primary-s);
  color: var(--c-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-16);
  font-weight: 600;
}

.code-card h3 {
  font-size: var(--fs-16);
  font-weight: 600;
}

.code-lead {
  margin: var(--sp-4) 0 var(--sp-16);
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.code {
  padding: var(--sp-12);
  border-radius: var(--r-8);
  background: var(--c-primary-100);
  color: var(--c-primary-d);
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: var(--fs-24);
  letter-spacing: 4px;
}

.code-meta {
  display: flex;
  flex-direction: column;
  gap: var(--sp-8);
  margin: var(--sp-16) 0;
  text-align: left;
}

.code-meta div {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-12);
  font-size: var(--fs-12);
}

.code-meta dt {
  flex: none;
  color: var(--c-ink-400);
}

.code-meta dd {
  margin: 0;
  color: var(--c-ink-800);
  text-align: right;
}

.code-acts {
  display: flex;
  gap: var(--sp-8);
}

.code-acts > * {
  flex: 1;
}

@media (max-width: 1000px) {
  .detail,
  .lower,
  .sk-detail {
    grid-template-columns: 1fr;
    gap: var(--sp-24);
  }

  .gallery {
    max-width: 560px;
  }
}

@media (max-width: 640px) {
  .buyrow {
    flex-wrap: wrap;
  }

  .buy-btn {
    flex-basis: 100%;
  }
}
</style>
