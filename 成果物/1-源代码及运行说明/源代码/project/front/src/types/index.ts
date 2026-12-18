// 与后端共享的 DTO 与错误类型：zod schema 是唯一来源，类型一律 z.infer 导出。
// 后端副本见 project/backend/src/lib/schema.ts（入参），改字段时两边一起改，
// 这样前端拿到的类型不会和后端的校验规则各说各话
import { z } from 'zod'
import { conditionSchema } from './schemas'

// 入参 schema 的唯一实现在 types/schemas.ts，后端也从那里 import；
// 这里只负责转出，页面继续从 '@/types' 引用即可
export {
  conditionSchema,
  donateItemSchema,
  loginSchema,
  receiveSchema,
  rejectSchema,
} from './schemas'
export type { Condition, DonateItemInput, LoginInput, ReceiveInput, RejectInput } from './schemas'

/** 业务错误：code 为后端错误码，message 为可直接展示的中文文案 */
export class BizError extends Error {
  readonly code: number
  /** 1001 时后端回传的字段名，用于把错误落回对应输入框 */
  readonly field?: string

  constructor(code: number, message: string, field?: string) {
    super(message)
    this.name = 'BizError'
    this.code = code
    this.field = field
  }
}

// ---------- 枚举（SQLite 不支持 enum，取值由 zod 兜底） ----------

export const roleSchema = z.enum(['STUDENT', 'ADMIN'])
export type Role = z.infer<typeof roleSchema>

export const itemStatusSchema = z.enum([
  'PENDING',
  'REJECTED',
  'RECEIVING',
  'ON_SHELF',
  'OFFLINE',
  'CLOSED',
])
export type ItemStatus = z.infer<typeof itemStatusSchema>

// ---------- 用户与登录 ----------

export const userInfoSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  role: roleSchema,
  studentNo: z.string(),
})
export type UserInfo = z.infer<typeof userInfoSchema>

export const loginResultSchema = z.object({
  token: z.string(),
  user: userInfoSchema,
})
export type LoginResult = z.infer<typeof loginResultSchema>

// ---------- 字典（stores/dict.ts 消费） ----------

export const categorySchema = z.object({
  id: z.number().int(),
  name: z.string(),
  slug: z.string(),
  icon: z.string(),
  weightPerUnitKg: z.number(),
  co2FactorPerKg: z.number(),
  sortOrder: z.number().int(),
})
export type Category = z.infer<typeof categorySchema>

export const stationSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  address: z.string(),
  openHours: z.string(),
  contactPhone: z.string().nullable().optional(),
})
export type Station = z.infer<typeof stationSchema>

// ---------- 发现页（GET /api/items） ----------

export const discoverItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  categoryName: z.string(),
  condition: conditionSchema,
  images: z.array(z.string()),
  available: z.number().int(),
  totalQty: z.number().int(),
  stationName: z.string(),
})
export type DiscoverItem = z.infer<typeof discoverItemSchema>

export const discoverSortSchema = z.enum(['latest', 'available', 'co2'])
export type DiscoverSort = z.infer<typeof discoverSortSchema>

export const discoverSummarySchema = z.object({
  circulatedPieces: z.number().int(),
  co2SavedKg: z.number(),
})

export const discoverItemsDataSchema = z.object({
  list: z.array(discoverItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  size: z.number().int(),
  categories: z.array(categorySchema),
  stations: z.array(stationSchema),
  summary: discoverSummarySchema,
})
export type DiscoverItemsData = z.infer<typeof discoverItemsDataSchema>

// ---------- 物品详情（GET /api/items/:id） ----------

export const itemLogEntrySchema = z.object({
  action: z.string(),
  actionLabel: z.string(),
  qty: z.number().int().nullable(),
  createdAt: z.string(),
  operatorRole: roleSchema,
  operatorName: z.string(),
  // 备注承载驳回原因、数量修正差额等关键信息，履历要能展示
  note: z.string().nullable(),
})
export type ItemLogEntry = z.infer<typeof itemLogEntrySchema>

export const itemDetailSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  description: z.string(),
  code: z.string().nullable(),
  condition: conditionSchema,
  status: itemStatusSchema,
  images: z.array(z.string()),
  totalQty: z.number().int(),
  reservedQty: z.number().int(),
  collectedQty: z.number().int(),
  available: z.number().int(),
  watched: z.boolean().optional(),
  watchCount: z.number().int().optional(),
  rejectReason: z.string().nullable(),
  category: z.object({ id: z.number().int(), name: z.string() }),
  station: z.object({
    id: z.number().int(),
    name: z.string(),
    address: z.string(),
    openHours: z.string(),
  }),
  co2SavedKg: z.number(),
  submittedAt: z.string(),
  shelfAt: z.string().nullable(),
  policy: z.object({ ttlDays: z.number().int(), maxPending: z.number().int() }),
  logs: z.array(itemLogEntrySchema),
})
export type ItemDetail = z.infer<typeof itemDetailSchema>

// ---------- 我的记录（GET /api/my/donations、GET /api/my/reservations） ----------

export const reservationStatusSchema = z.enum(['PENDING', 'COLLECTED', 'CANCELLED', 'EXPIRED'])
export type ReservationStatus = z.infer<typeof reservationStatusSchema>

export const myDonationSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  status: itemStatusSchema,
  totalQty: z.number().int(),
  collectedQty: z.number().int(),
  available: z.number().int(),
  watched: z.boolean().optional(),
  watchCount: z.number().int().optional(),
  rejectReason: z.string().nullable(),
  submittedAt: z.string(),
  stationName: z.string(),
  images: z.array(z.string()),
})
export type MyDonation = z.infer<typeof myDonationSchema>

export const myReservationSchema = z.object({
  id: z.number().int(),
  itemId: z.number().int(),
  code: z.string(),
  qty: z.number().int(),
  expireAt: z.string(),
  status: reservationStatusSchema,
  itemTitle: z.string(),
  stationName: z.string(),
})
export type MyReservation = z.infer<typeof myReservationSchema>

export const myWatchSchema = z.object({
  itemId: z.number().int(),
  title: z.string(),
  status: itemStatusSchema,
  condition: conditionSchema,
  categoryName: z.string(),
  stationName: z.string(),
  totalQty: z.number().int(),
  available: z.number().int(),
  images: z.array(z.string()),
  watchedAt: z.string(),
})
export type MyWatch = z.infer<typeof myWatchSchema>

export const notificationTypeSchema = z.enum(['ITEM_RELEASED', 'ITEM_COLLECTED_OUT'])
export type NotificationType = z.infer<typeof notificationTypeSchema>

export const notificationItemSchema = z.object({
  id: z.number().int(),
  itemId: z.number().int().nullable(),
  type: notificationTypeSchema,
  title: z.string(),
  content: z.string(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
})
export type NotificationItem = z.infer<typeof notificationItemSchema>

export const myNotificationsDataSchema = z.object({
  list: z.array(notificationItemSchema),
  unreadCount: z.number().int(),
})
export type MyNotificationsData = z.infer<typeof myNotificationsDataSchema>

// ---------- 后台用户管理 ----------

export const adminUserRowSchema = z.object({
  id: z.number().int(),
  studentNo: z.string(),
  name: z.string(),
  role: roleSchema,
  phone: z.string().nullable(),
  building: z.string().nullable(),
  createdAt: z.string(),
  lastLoginAt: z.string().nullable(),
  donationCount: z.number().int(),
  reservationCount: z.number().int(),
  watchCount: z.number().int(),
})
export type AdminUserRow = z.infer<typeof adminUserRowSchema>

export const adminUsersDataSchema = z.object({
  list: z.array(adminUserRowSchema),
  total: z.number().int(),
  page: z.number().int(),
  size: z.number().int(),
  counts: z.record(z.number()),
})
export type AdminUsersData = z.infer<typeof adminUsersDataSchema>

// ---------- 后台物品管理 ----------

export const adminItemRowSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  description: z.string(),
  code: z.string().nullable(),
  condition: conditionSchema,
  status: itemStatusSchema,
  totalQty: z.number().int(),
  available: z.number().int(),
  watched: z.boolean().optional(),
  watchCount: z.number().int().optional(),
  rejectReason: z.string().nullable(),
  images: z.array(z.string()),
  submittedAt: z.string(),
  receivedAt: z.string().nullable(),
  shelfAt: z.string().nullable(),
  approvedAt: z.string().nullable(),
  categoryName: z.string(),
  stationName: z.string(),
  donorName: z.string(),
  donorStudentNo: z.string(),
})
export type AdminItemRow = z.infer<typeof adminItemRowSchema>

export const adminItemsDataSchema = z.object({
  list: z.array(adminItemRowSchema),
  total: z.number().int(),
  page: z.number().int(),
  size: z.number().int(),
  counts: z.record(z.number()),
  categories: z.array(z.object({ id: z.number().int(), name: z.string() })),
})
export type AdminItemsData = z.infer<typeof adminItemsDataSchema>

// ---------- 核销台 ----------

export const redeemResultSchema = z.object({
  itemTitle: z.string(),
  qty: z.number().int(),
  collectedAt: z.string(),
  itemClosed: z.boolean(),
  remaining: z.number().int(),
  receiverName: z.string(),
  receiverStudentNo: z.string(),
})
export type RedeemResult = z.infer<typeof redeemResultSchema>

export const pendingReservationSchema = z.object({
  code: z.string(),
  itemTitle: z.string(),
  qty: z.number().int(),
  expireAt: z.string(),
  receiverName: z.string(),
  receiverStudentNo: z.string(),
})
export type PendingReservation = z.infer<typeof pendingReservationSchema>

export const redeemedRecordSchema = z.object({
  code: z.string(),
  itemTitle: z.string(),
  qty: z.number().int(),
  collectedAt: z.string(),
  operatorNo: z.string(),
})
export type RedeemedRecord = z.infer<typeof redeemedRecordSchema>

export const todayDataSchema = z.object({
  pending: z.array(pendingReservationSchema),
  redeemedToday: z.array(redeemedRecordSchema),
  stats: z.object({ orders: z.number().int(), pieces: z.number().int() }),
  station: z.object({ name: z.string(), openHours: z.string() }).nullable(),
})
export type TodayData = z.infer<typeof todayDataSchema>

// ---------- 预约 ----------

export const reservationCreatedSchema = z.object({
  reservationId: z.number().int(),
  code: z.string(),
  qty: z.number().int(),
  expireAt: z.string(),
  available: z.number().int(),
})
export type ReservationCreated = z.infer<typeof reservationCreatedSchema>

// ---------- 统计看板（GET /api/admin/stats/overview） ----------
// 所有聚合值均由服务端算好，前端只渲染：percent 已保证合计 100，
// 颜色也随数据返回，图例顺序与环图扇区顺序因此不会错位

export const categoryShareSchema = z.object({
  name: z.string(),
  count: z.number().int(),
  percent: z.number().int(),
  color: z.string(),
})
export type CategoryShare = z.infer<typeof categoryShareSchema>

export const monthlyFlowPointSchema = z.object({
  month: z.string(),
  count: z.number().int(),
})
export type MonthlyFlowPoint = z.infer<typeof monthlyFlowPointSchema>

export const staleItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  categoryName: z.string(),
  available: z.number().int(),
  days: z.number().int(),
})
export type StaleItem = z.infer<typeof staleItemSchema>

export const funnelStageSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.number().int(),
  percent: z.number().int(),
})
export type FunnelStage = z.infer<typeof funnelStageSchema>

export const carbonFactorSchema = z.object({
  name: z.string(),
  weightPerUnitKg: z.number(),
  co2FactorPerKg: z.number(),
  unitCo2Kg: z.number(),
})
export type CarbonFactor = z.infer<typeof carbonFactorSchema>

export const dashboardDataSchema = z.object({
  range: z.string(),
  rangeLabel: z.string(),
  prevRangeLabel: z.string(),
  generatedAt: z.string(),
  kpi: z.object({
    onShelfBatches: z.number().int(),
    onShelfBatchesDelta: z.number().int(),
    quarterCollected: z.number().int(),
    quarterCollectedDeltaPct: z.number().nullable(),
    avgShelfDays: z.number(),
    avgShelfDaysDelta: z.number().nullable(),
  }),
  categoryDistribution: z.array(categoryShareSchema),
  collectedTotal: z.number().int(),
  monthlyFlow: z.array(monthlyFlowPointSchema),
  staleItems: z.array(staleItemSchema),
  carbonTotal: z.number(),
  carbonDeltaPct: z.number().nullable(),
  carbonFactors: z.array(carbonFactorSchema),
  funnel: z.array(funnelStageSchema),
})
export type DashboardData = z.infer<typeof dashboardDataSchema>

// ---- 展示映射：状态/成色的中文与语义色（与原型 06 的标签体系一致）----

export const ITEM_STATUS_TEXT: Record<string, string> = {
  PENDING: '待审核',
  REJECTED: '已驳回',
  RECEIVING: '待收货',
  ON_SHELF: '在架',
  OFFLINE: '已下架',
  CLOSED: '已完结',
}

export const CONDITION_TEXT: Record<string, string> = {
  NEW: '全新',
  GOOD: '良好',
  USABLE: '可用',
}
