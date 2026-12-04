// 与后端共享的 DTO 与错误类型：zod schema 是唯一来源，类型一律 z.infer 导出。
// 后端副本见 project/backend/src/lib/schema.ts（入参），改字段时两边一起改，
// 这样前端拿到的类型不会和后端的校验规则各说各话
import { z } from 'zod'

/** 业务错误：code 为后端错误码，message 为可直接展示的中文文案 */
export class BizError extends Error {
  readonly code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'BizError'
    this.code = code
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
/**
 * 登录入参规则：与 backend/src/lib/schema.ts 的 loginSchema 逐字一致。
 * 前端先校验只是为了少发一次无效请求，服务端仍会独立校验——校验放两端不是重复，
 * 而是保证绕过页面直接调接口时规则同样生效。
 */
export const loginSchema = z.object({
  // admin 账号只有 5 位，所以下限是 3 而不是原型里的 6（与后端保持一致）
  studentNo: z
    .string({ required_error: '请输入学号' })
    .trim()
    .min(3, '账号长度至少 3 位')
    .max(20, '账号长度不超过 20 位')
    .regex(/^[A-Za-z0-9]+$/, '账号仅支持字母与数字'),
  password: z
    .string({ required_error: '请输入密码' })
    .min(1, '请输入密码')
    .max(64, '密码长度不正确'),
})

export type LoginInput = z.infer<typeof loginSchema>

export const conditionSchema = z.enum(['NEW', 'GOOD', 'USABLE'])
export type Condition = z.infer<typeof conditionSchema>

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

// ---------- 捐赠登记（POST /api/items、PATCH /api/items/:id） ----------

// 与 project/backend/src/lib/schema.ts 的 donateItemSchema 保持逐字一致：
// 前端用它做字段级校验，后端用它兜底，文案因此只需维护一套
export const donateItemSchema = z.object({
  title: z
    .string({ required_error: '请填写物品标题' })
    .trim()
    .min(4, '标题至少 4 个字')
    .max(40, '标题不超过 40 字'),
  categoryId: z
    .number({ required_error: '请选择品类', invalid_type_error: '请选择品类' })
    .int('请选择品类')
    .positive('请选择品类'),
  condition: z.enum(['NEW', 'GOOD', 'USABLE'], { errorMap: () => ({ message: '请选择成色' }) }),
  totalQty: z
    .number({ required_error: '请填写数量', invalid_type_error: '数量必须为整数' })
    .int('数量必须为整数')
    .min(1, '数量至少 1 件')
    .max(20, '单批次最多 20 件，建议分批提交'),
  stationId: z
    .number({ required_error: '请选择送达驿站', invalid_type_error: '请选择送达驿站' })
    .int('请选择送达驿站')
    .positive('请选择送达驿站'),
  description: z
    .string({ required_error: '请填写物品描述' })
    .trim()
    .min(10, '描述至少 10 个字')
    .max(200, '描述不超过 200 字'),
  images: z
    .array(z.string().regex(/^[A-Za-z0-9-]+\.(jpg|jpeg|png|webp)$/, '图片地址不合法'))
    .max(6, '最多上传 6 张图片')
    .default([]),
})
export type DonateItemInput = z.infer<typeof donateItemSchema>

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
