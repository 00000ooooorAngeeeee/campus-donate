<template>
  <SiteHeader />

  <PageContainer>
    <nav class="tabs" aria-label="我的记录分类">
      <button
        type="button"
        class="tab"
        :aria-pressed="tab === 'received'"
        :class="{ on: tab === 'received' }"
        @click="tab = 'received'"
      >
        我领的<span class="cnt">{{ reservations.length }}</span>
      </button>
      <button
        type="button"
        class="tab"
        :aria-pressed="tab === 'donated'"
        :class="{ on: tab === 'donated' }"
        @click="tab = 'donated'"
      >
        我捐的<span class="cnt">{{ visibleDonations.length }}</span>
      </button>
      <button
        type="button"
        class="tab"
        :aria-pressed="tab === 'watched'"
        :class="{ on: tab === 'watched' }"
        @click="tab = 'watched'"
      >
        我的收藏<span class="cnt">{{ watches.length }}</span>
      </button>
    </nav>

    <!-- 我领的：领取码 + 倒计时，时效性最强，所以作为默认 Tab -->
    <AsyncState
      v-if="tab === 'received'"
      :loading="loading"
      :error="error"
      :forbidden="errorCode === 1003"
      :empty="reservations.length === 0"
      @retry="refresh"
    >
      <ul class="res-grid" aria-label="我的预约">
        <li
          v-for="res in reservations"
          :key="res.id"
          class="res-card"
          :class="{ 'is-done': res.status !== 'PENDING' }"
        >
          <header class="res-hd">
            <span class="res-title" :title="res.itemTitle">{{ res.itemTitle }}</span>
            <AppTag :variant="resStatusVariant(res)">{{ resStatusText(res) }}</AppTag>
          </header>

          <div class="res-bd">
            <!-- 整块可点：工作人员隔着屏幕听不清时，复制比念更可靠 -->
            <button type="button" class="codebox" @click="copyCode(res.code)">
              <span class="code-info">
                <span class="lb">领取码</span>
                <span class="cd">{{ res.code }}</span>
              </span>
              <span class="cp">复制</span>
            </button>

            <div class="kv">
              <span>驿站</span><b>{{ res.stationName }}</b>
            </div>
            <div class="kv">
              <span>数量</span><b>{{ res.qty }} 件</b>
            </div>
            <div class="kv">
              <span>到期时间</span><b>{{ formatDateTime(res.expireAt) }}</b>
            </div>

            <div class="cdown">
              <span v-if="res.status === 'PENDING'" class="tm" :class="{ urgent: isUrgent(res) }">
                剩余 <b>{{ remainingText(res) }}</b>，{{
                  isUrgent(res) ? '请尽快到店领取' : '逾期将自动释放'
                }}
              </span>
              <span v-else-if="res.status === 'EXPIRED'" class="tm done">已超时，数量已释放</span>
              <span v-else-if="res.status === 'CANCELLED'" class="tm done">已取消，数量已归还</span>
              <span v-else class="tm done">已领取，感谢你的参与</span>
            </div>

            <div class="res-acts">
              <AppButton variant="ghost" size="sm" @click="goDetail(res.itemId)"
                >查看物品</AppButton
              >
              <AppButton
                v-if="res.status === 'PENDING'"
                variant="ghost"
                size="sm"
                @click="askCancel(res)"
              >
                取消预约
              </AppButton>
            </div>
          </div>
        </li>
      </ul>

      <template #skeleton>
        <div class="res-grid" aria-hidden="true">
          <div v-for="n in 2" :key="n" class="sk-card">
            <div class="sk-line w-60" />
            <div class="sk-box h-64" />
            <div class="sk-line w-80" />
            <div class="sk-line w-50" />
          </div>
        </div>
      </template>

      <template #empty>
        <EmptyState
          title="还没有预约记录"
          description="发现页里也许正好有你缺的东西，去逛逛看。"
          action-text="去逛逛"
          secondary-text="去捐赠"
          @action="router.push('/discover')"
          @secondary="router.push('/donate')"
        />
      </template>
    </AsyncState>

    <!-- 我捐的：状态徽标 + 已被领走数 + 行内展开履历 -->
    <AsyncState
      v-else-if="tab === 'donated'"
      :loading="loading"
      :error="error"
      :forbidden="errorCode === 1003"
      :empty="visibleDonations.length === 0"
      @retry="refresh"
    >
      <ul class="panel" aria-label="我捐赠的批次">
        <li
          v-for="row in visibleDonations"
          :id="`donation-${row.id}`"
          :key="row.id"
          class="rec"
          :class="{ 'is-expanded': expandedId === row.id, 'is-highlight': highlightId === row.id }"
        >
          <div class="rec-row">
            <!-- 透明按钮覆盖整行：整行可点，但不把容器写成 div role=button，也不嵌套按钮 -->
            <button
              type="button"
              class="rec-hit"
              :aria-expanded="expandedId === row.id"
              :aria-controls="`donation-logs-${row.id}`"
              :aria-label="`${expandedId === row.id ? '收起' : '展开'}履历：${row.title}`"
              @click="toggleRow(row)"
            />
            <div class="thumb">
              <BlurUpImage
                v-if="row.images.length"
                :src="`/uploads/${row.images[0]}`"
                alt="物品照片"
                ratio="1 / 1"
              />
              <CategoryArtPlaceholder v-else size="sm" ratio="1 / 1" />
            </div>

            <div class="info">
              <div class="tt">
                {{ row.title }}
                <AppTag :variant="itemStatusVariant(row.status)">{{
                  ITEM_STATUS_TEXT[row.status]
                }}</AppTag>
              </div>
              <div class="meta">
                <span
                  >提交 <b>{{ formatSubmitted(row.submittedAt) }}</b></span
                >
                <span>
                  共 <b>{{ row.totalQty }}</b> 件 · 已被领走 <b>{{ row.collectedQty }}</b> 件 · 剩余
                  <b>{{ row.available }}</b> 件
                </span>
                <span>{{ row.stationName }}</span>
              </div>
              <div v-if="row.status === 'REJECTED'" class="reject" @click.stop>
                <b>驳回原因：</b>{{ row.rejectReason || '管理员未填写具体原因' }}
              </div>
            </div>

            <div class="right">
              <span class="hint-text">{{ itemHint(row) }}</span>
              <div class="row-acts">
                <template v-if="row.status === 'REJECTED'">
                  <AppButton variant="ghost" size="sm" @click.stop="askAbandon(row)"
                    >放弃</AppButton
                  >
                  <AppButton size="sm" @click.stop="goResubmit(row.id)">修改重提</AppButton>
                </template>
                <AppButton v-else variant="ghost" size="sm" @click.stop="goDetail(row.id)">
                  查看详情
                </AppButton>
              </div>
            </div>
          </div>

          <div v-if="expandedId === row.id" :id="`donation-logs-${row.id}`" class="expand">
            <div class="expand-head">
              <span>流转履历</span>
              <span class="dim">他人信息已脱敏</span>
            </div>
            <p v-if="logsLoadingId === row.id" class="expand-hint">正在加载履历…</p>
            <p v-else-if="logsError[row.id]" class="expand-hint">
              {{ logsError[row.id] }}
              <button type="button" class="retry-link" @click.stop="loadLogs(row.id)">重试</button>
            </p>
            <Timeline v-else :nodes="timelineFor(row)" />
          </div>
        </li>
      </ul>

      <template #skeleton>
        <div class="panel" aria-hidden="true">
          <div v-for="n in 3" :key="n" class="sk-rec">
            <div class="sk-thumb" />
            <div class="sk-rec-info">
              <div class="sk-line w-50" />
              <div class="sk-line w-80" />
            </div>
          </div>
        </div>
      </template>

      <template #empty>
        <EmptyState
          v-if="donationsFilteredEmpty"
          title="当前没有可显示的捐赠记录"
          description="已放弃的驳回记录不会继续出现在这里。"
          action-text="去捐赠"
          secondary-text="去逛逛"
          @action="router.push('/donate')"
          @secondary="router.push('/discover')"
        />
        <EmptyState
          v-else
          title="还没有捐赠记录"
          description="整理宿舍时，把还能用的东西交给下一位同学吧。"
          action-text="去捐赠"
          secondary-text="去逛逛"
          @action="router.push('/donate')"
          @secondary="router.push('/discover')"
        />
      </template>
    </AsyncState>

    <!-- 我的收藏：关注锁定或心仪物品，余量变化实时可见 -->
    <AsyncState
      v-else
      :loading="loading"
      :error="error"
      :forbidden="errorCode === 1003"
      :empty="watches.length === 0"
      @retry="refresh"
    >
      <ul class="panel" aria-label="我的收藏">
        <li v-for="w in watches" :key="w.itemId" class="rec">
          <div class="rec-row">
            <div class="thumb">
              <BlurUpImage
                v-if="w.images.length"
                :src="`/uploads/${w.images[0]}`"
                :alt="w.title"
                ratio="1 / 1"
              />
              <CategoryArtPlaceholder v-else :category-name="w.categoryName" size="sm" ratio="1 / 1" />
            </div>

            <div class="info">
              <div class="tt">
                <span>{{ w.title }}</span>
                <AppTag :variant="watchStatusVariant(w)">{{ watchStatusText(w) }}</AppTag>
              </div>
              <div class="meta">
                <span>{{ w.categoryName }} · {{ CONDITION_TEXT[w.condition] }}</span>
                <span>{{ w.stationName }}</span>
                <span>收藏于 {{ formatSubmitted(w.watchedAt) }}</span>
              </div>
            </div>

            <div class="right">
              <div class="row-acts">
                <AppButton variant="ghost" size="sm" @click="goDetail(w.itemId)">查看物品</AppButton>
                <AppButton variant="ghost" size="sm" @click="removeWatch(w.itemId)"
                  >取消收藏</AppButton
                >
              </div>
            </div>
          </div>
        </li>
      </ul>

      <template #skeleton>
        <div class="sk-list" aria-hidden="true">
          <div v-for="n in 3" :key="n" class="sk-rec">
            <div class="sk-thumb" />
            <div class="sk-rec-info">
              <div class="sk-line w-50" />
              <div class="sk-line w-80" />
            </div>
          </div>
        </div>
      </template>

      <template #empty>
        <EmptyState
          title="还没有收藏关注的物品"
          description="遇到已被别人约满锁单或心仪的物品时点「收藏关注」，余量释放或被领走时系统会通知你。"
          action-text="去逛逛"
          @action="router.push('/discover')"
        />
      </template>
    </AsyncState>

    <!-- 取消预约 / 放弃捐赠共用一个原生 dialog：焦点锁定、Esc 关闭都由浏览器保证 -->
    <Teleport to="body">
      <dialog
        ref="confirmDialog"
        class="confirm-dialog"
        aria-labelledby="confirm-title"
        @keydown="onConfirmKeydown"
        @cancel.prevent="confirmState = null"
        @click.self="confirmState = null"
      >
        <div v-if="confirmState" class="dialog">
          <h3 id="confirm-title">{{ confirmTitle }}</h3>
          <p>{{ confirmText }}</p>
          <div class="dialog-acts">
            <AppButton variant="ghost" :disabled="confirming" @click="confirmState = null"
              >再想想</AppButton
            >
            <AppButton :loading="confirming" @click="confirmAction">
              确认{{ confirmState.kind === 'cancel' ? '取消' : '放弃' }}
            </AppButton>
          </div>
        </div>
      </dialog>
    </Teleport>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dayjs from 'dayjs'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import PageContainer from '@/components/layout/PageContainer.vue'
import AsyncState from '@/components/base/AsyncState.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppTag from '@/components/base/AppTag.vue'
import BlurUpImage from '@/components/base/BlurUpImage.vue'
import CategoryArtPlaceholder from '@/components/business/CategoryArtPlaceholder.vue'
import Timeline from '@/components/business/Timeline.vue'
import { fetchItemDetail, unwatchItem } from '@/api/items'
import {
  cancelReservation,
  fetchMyDonations,
  fetchMyReservations,
  fetchMyWatches,
} from '@/api/my'
import { useDialogFocus } from '@/composables/useDialogFocus'
import { useRequest } from '@/composables/useRequest'
import { useToast } from '@/composables/useToast'
import { useUserStore } from '@/stores/user'
import {
  BizError,
  CONDITION_TEXT,
  ITEM_STATUS_TEXT,
  type ItemLogEntry,
  type ItemStatus,
  type MyDonation,
  type MyReservation,
  type MyWatch,
  type ReservationStatus,
} from '@/types'

const DAY_MS = 24 * 60 * 60 * 1000

const RES_STATUS_TEXT: Record<ReservationStatus, string> = {
  PENDING: '待领取',
  COLLECTED: '已领取',
  CANCELLED: '已取消',
  EXPIRED: '已超时',
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { showToast } = useToast()

// 一次取齐三个 Tab：切换不重新请求，角标也能同时显示
const { data, loading, error, errorCode, refresh } = useRequest(async () => {
  const [donations, reservations, watches] = await Promise.all([
    fetchMyDonations(),
    fetchMyReservations(),
    fetchMyWatches(),
  ])
  return { donations, reservations, watches }
})

const donations = computed(() => data.value?.donations ?? [])
const reservations = computed(() => data.value?.reservations ?? [])
const watches = computed(() => data.value?.watches ?? [])

// "放弃"没有对应接口（接口预算已满），用本地隐藏实现，并按用户隔离
const DISMISS_KEY = `qiantang_dismissed_donations_${userStore.userInfo?.id ?? 'anon'}`
function loadDismissed(): Set<number> {
  try {
    const raw = localStorage.getItem(DISMISS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(
      Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : [],
    )
  } catch {
    return new Set()
  }
}
const dismissedIds = ref<Set<number>>(loadDismissed())
const visibleDonations = computed(() =>
  donations.value.filter((row) => !dismissedIds.value.has(row.id)),
)
const donationsFilteredEmpty = computed(
  () => donations.value.length > 0 && visibleDonations.value.length === 0,
)

type TabKey = 'received' | 'donated' | 'watched'
const tab = ref<TabKey>('received')
const highlightId = ref(0)
let initialised = false

// 默认落在"我领的"；没有预约或从捐赠成功跳来（带 highlight）时改落在"我捐的"
watch(
  data,
  async (value) => {
    if (!value || initialised) return
    initialised = true
    if (route.query.tab === 'watched') {
      tab.value = 'watched'
      return
    }
    const highlight = Number(route.query.highlight)
    if (Number.isInteger(highlight) && highlight > 0) {
      highlightId.value = highlight
      tab.value = 'donated'
      await nextTick()
      document.getElementById(`donation-${highlight}`)?.scrollIntoView({ block: 'center' })
      return
    }
    if (value.reservations.length === 0) tab.value = 'donated'
  },
  { immediate: true },
)

// ---------------------------------------------------------------- 我捐的

const expandedId = ref(0)
const logsCache = reactive<Record<number, ItemLogEntry[]>>({})
const logsLoadingId = ref(0)
const logsError = reactive<Record<number, string>>({})

async function loadLogs(itemId: number): Promise<void> {
  if (logsCache[itemId] || logsLoadingId.value === itemId) return
  logsLoadingId.value = itemId
  delete logsError[itemId]
  try {
    const detail = await fetchItemDetail(itemId)
    logsCache[itemId] = detail.logs
  } catch (e) {
    logsError[itemId] = e instanceof BizError ? e.message : '履历加载失败，请重试'
  } finally {
    if (logsLoadingId.value === itemId) logsLoadingId.value = 0
  }
}

async function toggleRow(row: MyDonation): Promise<void> {
  if (expandedId.value === row.id) {
    expandedId.value = 0
    return
  }
  expandedId.value = row.id
  await loadLogs(row.id)
}

function timelineFor(row: MyDonation) {
  const logs = logsCache[row.id] ?? []
  return [
    ...logs.map((log, index) => ({
      key: `log-${index}`,
      title: log.qty && log.qty > 0 ? `${log.actionLabel} ${log.qty} 件` : log.actionLabel,
      meta: log.operatorName,
      time: dayjs(log.createdAt).format('MM-DD HH:mm'),
      note: log.note ?? undefined,
      state: 'done' as const,
    })),
    {
      key: 'current',
      title: row.status === 'ON_SHELF' ? '当前在架' : ITEM_STATUS_TEXT[row.status],
      meta: `剩余 ${row.available} 件`,
      state: row.status === 'ON_SHELF' ? ('current' as const) : ('done' as const),
    },
  ]
}

function itemStatusVariant(
  status: ItemStatus,
): 'neutral' | 'primary' | 'success' | 'danger' | 'warning' {
  if (status === 'ON_SHELF') return 'primary'
  if (status === 'CLOSED') return 'success'
  if (status === 'REJECTED') return 'danger'
  if (status === 'RECEIVING') return 'warning'
  return 'neutral'
}

function itemHint(row: MyDonation): string {
  if (row.status === 'PENDING') return '预计 1 个工作日内处理'
  if (row.status === 'ON_SHELF') return `当前在架 · 剩余 ${row.available} 件`
  if (row.status === 'CLOSED') return '已全部领走'
  if (row.status === 'OFFLINE') return '已下架'
  if (row.status === 'REJECTED') return '请修改后重新提交'
  return ''
}

// ---------------------------------------------------------------- 我领的

const now = ref(Date.now())
let ticker: number | undefined

onMounted(() => {
  ticker = window.setInterval(() => {
    now.value = Date.now()
  }, 1000)
})

onBeforeUnmount(() => {
  if (ticker) window.clearInterval(ticker)
})

function remainingMs(res: MyReservation): number {
  return new Date(res.expireAt).getTime() - now.value
}

function isUrgent(res: MyReservation): boolean {
  return remainingMs(res) < DAY_MS
}

function remainingText(res: MyReservation): string {
  const totalMinutes = Math.max(0, Math.floor(remainingMs(res) / 60000))
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return `${days} 天 ${hours} 小时`
  if (hours > 0) return `${hours} 小时 ${minutes} 分`
  return `${minutes} 分`
}

function resStatusText(res: MyReservation): string {
  // 不足 1 天的紧迫感放在状态徽标上，比只在倒计时里标红更容易被看到
  if (res.status === 'PENDING' && isUrgent(res)) return '剩余不足 1 天'
  return RES_STATUS_TEXT[res.status]
}

function resStatusVariant(res: MyReservation): 'accent' | 'danger' | 'success' | 'neutral' {
  if (res.status === 'PENDING') return isUrgent(res) ? 'danger' : 'accent'
  if (res.status === 'COLLECTED') return 'success'
  return 'neutral'
}

/** 静默同步预约列表：不触发整页骨架屏，用于取消后与倒计时归零 */
async function syncReservations(): Promise<void> {
  try {
    const fresh = await fetchMyReservations()
    const current = data.value
    if (current) data.value = { ...current, reservations: fresh }
  } catch {
    // 静默失败：保留旧数据，用户手动刷新或下次操作时会再同步
  }
}

// 倒计时归零不本地改状态，而是让服务端的惰性回收给出真实结果
const hasExpiredPending = computed(() =>
  reservations.value.some((res) => res.status === 'PENDING' && remainingMs(res) <= 0),
)
let expirySyncing = false
watch(hasExpiredPending, (hit) => {
  if (!hit || expirySyncing) return
  expirySyncing = true
  void syncReservations().finally(() => {
    window.setTimeout(() => {
      expirySyncing = false
      // 服务端时钟可能略慢，仍未回收就再对一次，但不在前端伪造状态
      if (hasExpiredPending.value) void syncReservations()
    }, 5000)
  })
})

async function copyCode(code: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(code)
    showToast('领取码已复制', 'success', code)
  } catch {
    // 非 HTTPS 环境没有 clipboard API，退回 execCommand
    try {
      const textarea = document.createElement('textarea')
      textarea.value = code
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      showToast('领取码已复制', 'success', code)
    } catch {
      showToast('复制失败', 'error', '请长按选择领取码后手动复制。')
    }
  }
}

// ---------------------------------------------------------------- 确认弹窗

type ConfirmState =
  { kind: 'cancel'; reservation: MyReservation } | { kind: 'abandon'; donation: MyDonation }

const confirmState = ref<ConfirmState | null>(null)
const confirming = ref(false)
const confirmDialog = ref<HTMLDialogElement | null>(null)

// 与预约成功弹窗同一套焦点策略：Tab 回环、Esc 关闭、关闭后焦点回到触发按钮
const { onKeydown: onConfirmKeydown } = useDialogFocus(
  confirmDialog,
  computed(() => confirmState.value !== null),
)

const confirmTitle = computed(() =>
  confirmState.value?.kind === 'cancel' ? '取消这个预约？' : '放弃这条捐赠？',
)

const confirmText = computed(() => {
  const state = confirmState.value
  if (!state) return ''
  return state.kind === 'cancel'
    ? `取消后 ${state.reservation.qty} 件数量将立即归还，需要重新预约才能领取。`
    : '放弃后这条记录将从你的记录中移除，且无法恢复。'
})

function askCancel(reservation: MyReservation): void {
  confirmState.value = { kind: 'cancel', reservation }
}

function askAbandon(donation: MyDonation): void {
  confirmState.value = { kind: 'abandon', donation }
}

function updateReservationStatus(id: number, status: ReservationStatus): void {
  const current = data.value
  if (!current) return
  data.value = {
    ...current,
    reservations: current.reservations.map((res) => (res.id === id ? { ...res, status } : res)),
  }
}

async function confirmAction(): Promise<void> {
  const state = confirmState.value
  if (!state || confirming.value) return
  confirming.value = true
  try {
    if (state.kind === 'cancel') {
      // 状态以服务端返回为准；卡片保留并转为"已取消"
      await cancelReservation(state.reservation.id)
      updateReservationStatus(state.reservation.id, 'CANCELLED')
      showToast(
        '已取消预约',
        'success',
        `${state.reservation.qty} 件数量已归还，需要重新预约才能领取。`,
      )
      void syncReservations()
    } else {
      dismissedIds.value = new Set([...dismissedIds.value, state.donation.id])
      localStorage.setItem(DISMISS_KEY, JSON.stringify([...dismissedIds.value]))
      showToast('已放弃捐赠', 'success', '该记录已从列表移除。')
    }
    confirmState.value = null
  } catch (e) {
    showToast('操作失败', 'error', e instanceof BizError ? e.message : '请稍后重试。')
  } finally {
    confirming.value = false
  }
}

// ---------------------------------------------------------------- 导航与格式化

function goDetail(id: number): void {
  void router.push(`/items/${id}`)
}

function goResubmit(id: number): void {
  void router.push({ path: '/donate', query: { edit: String(id) } })
}

function formatSubmitted(value: string): string {
  return dayjs(value).format('MM-DD HH:mm')
}

function formatDateTime(value: string): string {
  return dayjs(value).format('YYYY-MM-DD HH:mm')
}

function watchStatusText(w: MyWatch): string {
  if (w.status === 'ON_SHELF') {
    return w.available > 0 ? `余 ${w.available} 件可约` : '已约满锁单'
  }
  if (w.status === 'CLOSED') return '已被领完'
  return ITEM_STATUS_TEXT[w.status] ?? w.status
}

function watchStatusVariant(w: MyWatch): 'primary' | 'warning' | 'success' | 'neutral' {
  if (w.status === 'ON_SHELF') return w.available > 0 ? 'primary' : 'warning'
  if (w.status === 'CLOSED') return 'success'
  return 'neutral'
}

async function removeWatch(itemId: number): Promise<void> {
  try {
    await unwatchItem(itemId)
    if (data.value) {
      data.value = {
        ...data.value,
        watches: data.value.watches.filter((w) => w.itemId !== itemId),
      }
    }
    showToast('已取消收藏', 'success')
  } catch (e) {
    showToast('操作失败', 'error', e instanceof BizError ? e.message : '请稍后重试')
  }
}
</script>

<style scoped>
.tabs {
  display: inline-flex;
  padding: 4px;
  gap: 4px;
  margin-bottom: var(--sp-24);
  background: var(--c-ink-100);
  border-radius: 14px;
  flex-wrap: wrap;
}

.tab {
  position: relative;
  height: 36px;
  padding: 0 16px;
  border-radius: 10px;
  color: var(--c-ink-600);
  font-size: var(--fs-13, 13.5px);
  font-weight: 500;
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}

.tab:hover {
  color: var(--c-ink-900);
}

.tab.on {
  background: var(--c-white);
  color: var(--c-ink-900);
  font-weight: 600;
  box-shadow: var(--sh-1);
}

.cnt {
  margin-left: 5px;
  padding: 1px 6px;
  border-radius: var(--r-pill);
  background: rgba(18, 28, 22, 0.06);
  color: var(--c-ink-500);
  font-size: 11px;
  font-weight: 500;
}

.tab.on .cnt {
  background: var(--c-primary-s);
  color: var(--c-primary-d);
}

/* ---------------- 我捐的 ---------------- */

.panel {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  padding: 0 var(--sp-16);
  overflow: hidden;
}

.rec {
  padding: var(--sp-16) var(--sp-4);
  border-bottom: 1px solid var(--c-line-soft);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--dur-ease);
}

.rec:last-child {
  border-bottom: none;
}

.rec:hover {
  background: var(--c-bg-soft);
}

.rec.is-expanded {
  background: var(--c-bg-soft);
}

.rec.is-highlight {
  box-shadow: inset 3px 0 0 var(--c-primary);
  background: var(--c-primary-100);
}

.rec-row {
  position: relative;
  display: flex;
  gap: var(--sp-16);
}

/* 覆盖整行的透明按钮：保持"点整行展开"，同时保留真实的按钮语义 */
.rec-hit {
  position: absolute;
  inset: 0;
  z-index: 1;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

.rec-row .right {
  position: relative;
  z-index: 2;
}

.thumb {
  width: 86px;
  height: 86px;
  flex: none;
  border: 1px solid var(--c-line-soft);
  border-radius: 10px;
  background: var(--c-bg-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: var(--c-ink-300);
  font-size: var(--fs-12);
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info {
  flex: 1;
  min-width: 0;
}

.tt {
  display: flex;
  align-items: center;
  gap: var(--sp-8);
  font-size: var(--fs-14);
  font-weight: 600;
  margin-bottom: var(--sp-8);
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-16);
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.meta b {
  color: var(--c-ink-600);
  font-weight: 500;
}

.reject {
  margin-top: var(--sp-8);
  padding: var(--sp-8) var(--sp-12);
  background: var(--c-danger-s);
  border: 1px solid var(--c-danger-s);
  border-radius: var(--r-4);
  color: var(--c-danger);
  font-size: var(--fs-12);
  line-height: 1.7;
}

.right {
  width: 180px;
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--sp-8);
  text-align: right;
}

.hint-text {
  color: var(--c-ink-300);
  font-size: var(--fs-12);
}

.row-acts {
  display: flex;
  gap: var(--sp-8);
}

.expand {
  margin-top: var(--sp-12);
  padding: var(--sp-16);
  background: var(--c-white);
  border: 1px solid var(--c-line-soft);
  border-radius: var(--r-8);
  cursor: default;
}

.rec.is-expanded .expand {
  background: var(--c-bg-soft);
}

.expand-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: var(--sp-12);
  font-size: var(--fs-14);
  font-weight: 600;
}

.expand-head .dim {
  color: var(--c-ink-300);
  font-size: var(--fs-12);
  font-weight: 400;
}

.expand-hint {
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.retry-link {
  color: var(--c-primary);
  font-size: var(--fs-12);
  text-decoration: underline;
}

/* ---------------- 我领的 ---------------- */

.res-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.res-card {
  list-style: none;
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  overflow: hidden;
  transition: box-shadow var(--dur-base) var(--dur-ease);
}

.res-card:hover {
  box-shadow: var(--sh-2);
}

.res-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-8);
  padding: var(--sp-12) var(--sp-16);
  border-bottom: 1px solid var(--c-line-soft);
}

.res-title {
  font-size: var(--fs-14);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.res-bd {
  padding: var(--sp-16);
}

.codebox {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-12);
  margin-bottom: var(--sp-12);
  padding: var(--sp-12) var(--sp-16);
  background: var(--c-accent-s);
  border: 1px dashed var(--c-accent);
  border-radius: var(--r-8);
  text-align: left;
}

.codebox:hover {
  background: var(--c-accent-s);
  box-shadow: var(--sh-1);
}

.code-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.lb {
  color: var(--c-accent-d);
  font-size: 11px;
  letter-spacing: 0.5px;
}

.cd {
  color: var(--c-accent-d);
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: var(--fs-24);
  font-weight: 600;
  letter-spacing: 3px;
  line-height: 1.2;
}

.cp {
  flex: none;
  color: var(--c-accent-d);
  font-size: var(--fs-12);
}

.is-done .codebox {
  background: var(--c-ink-100);
  border-color: var(--c-line);
}

.is-done .lb,
.is-done .cd,
.is-done .cp {
  color: var(--c-ink-400);
}

.kv {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-12);
  color: var(--c-ink-400);
  font-size: var(--fs-12);
  line-height: 2.1;
}

.kv b {
  color: var(--c-ink-800);
  font-weight: 500;
  text-align: right;
}

.cdown {
  margin-top: var(--sp-12);
  padding-top: var(--sp-12);
  border-top: 1px dashed var(--c-line-soft);
  font-size: var(--fs-12);
}

.cdown .tm {
  color: var(--c-warning-d);
}

.cdown .tm b {
  font-variant-numeric: tabular-nums;
}

.cdown .tm.urgent {
  color: var(--c-danger);
  font-weight: 600;
}

.cdown .tm.done {
  color: var(--c-ink-400);
}

.res-acts {
  display: flex;
  gap: var(--sp-8);
  margin-top: var(--sp-12);
}

.res-acts > * {
  flex: 1;
}

/* ---------------- 骨架与弹窗 ---------------- */

.sk-rec {
  display: flex;
  gap: var(--sp-16);
  padding: var(--sp-16) var(--sp-4);
  border-bottom: 1px solid var(--c-line-soft);
}

.sk-thumb {
  width: 86px;
  height: 86px;
  flex: none;
  border-radius: var(--r-4);
}

.sk-rec-info {
  flex: 1;
  padding-top: var(--sp-8);
}

.sk-card {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  padding: var(--sp-16);
}

.sk-line,
.sk-box,
.sk-thumb {
  background: var(--c-ink-100);
  border-radius: var(--r-4);
  animation: sk-pulse calc(var(--dur-slow) * 3) ease-in-out infinite;
}

.sk-line {
  height: 14px;
  margin-bottom: var(--sp-12);
}

.sk-box {
  border-radius: var(--r-8);
  margin-bottom: var(--sp-12);
}

.h-64 {
  height: 64px;
}

.w-50 {
  width: 50%;
}

.w-60 {
  width: 60%;
}

.w-80 {
  width: 80%;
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

.confirm-dialog {
  margin: auto;
  padding: 0;
  border: none;
  background: transparent;
  max-width: none;
  max-height: none;
}

.confirm-dialog::backdrop {
  background: var(--c-mask);
}

.dialog {
  width: min(380px, 100%);
  padding: var(--sp-24);
  background: var(--glass-bg-strong);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--glass-border);
  border-radius: var(--r-16);
  box-shadow: var(--sh-3);
}

.dialog h3 {
  font-size: var(--fs-16);
  font-weight: 600;
  margin-bottom: var(--sp-8);
}

.dialog p {
  color: var(--c-ink-600);
  font-size: var(--fs-14);
  line-height: 1.8;
  margin-bottom: var(--sp-24);
}

.dialog-acts {
  display: flex;
  gap: var(--sp-8);
}

.dialog-acts > * {
  flex: 1;
}

@media (max-width: 960px) {
  .res-grid {
    grid-template-columns: 1fr;
  }

  .rec-row {
    flex-wrap: wrap;
  }

  .right {
    width: 100%;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    text-align: left;
    padding-left: 102px;
  }
}

@media (max-width: 600px) {
  .tab {
    min-height: 40px;
  }

  /* 375 下缩略图占了大半行，右侧操作区改为整行放在信息下方 */
  .right {
    padding-left: 0;
    flex-wrap: wrap;
    gap: var(--sp-8);
  }

  .row-acts {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
