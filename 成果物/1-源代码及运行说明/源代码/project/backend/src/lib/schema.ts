// 入参 zod schema：
// - 登录、捐赠、驳回原因、收货数量四份规则放在 front/src/types/schemas.ts，
//   前后端 import 同一份，不再维护两份文案；
// - 本文件只保留后端独有的查询参数与预约/核销入参。
import { z } from 'zod'
import { CONDITIONS } from './constants'

// 共享入参：显式转出，后端路由继续从 lib/schema 引用
export {
  donateItemSchema,
  loginSchema,
  receiveSchema,
  rejectSchema,
} from '../../../front/src/types/schemas'
export type {
  DonateItemInput,
  LoginInput,
  ReceiveInput,
  RejectInput,
} from '../../../front/src/types/schemas'

export const reserveSchema = z.object({
  // 上界 20 与"单批次 ≤20 件"的假设 A-02 对齐，可用量余量由条件更新兜底
  qty: z
    .number({ required_error: '数量必须为整数', invalid_type_error: '数量必须为整数' })
    .int('数量必须为整数')
    .min(1, '数量至少为 1 件')
    .max(20, '单次最多预约 20 件'),
})

export const redeemSchema = z.object({
  // 从聊天记录粘贴的码常带空格/连字符，入口处先归一化再校验长度
  code: z
    .string({ required_error: '请输入领取码' })
    .transform((s) => s.replace(/[\s-]/g, '').toUpperCase())
    .pipe(z.string().length(8, '领取码为 8 位字母或数字')),
})

export const adminItemsQuerySchema = z.object({
  status: z.enum(['PENDING', 'RECEIVING', 'ON_SHELF', 'REJECTED', 'OFFLINE']).default('PENDING'),
  keyword: z.string().trim().max(40, '关键词过长').optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(50).default(10),
})

// 发现页列表入参。condition 既可能是重复键（?condition=NEW&condition=GOOD），
// 也可能是前端拼的逗号串，这里统一归一成数组，避免两种写法只支持一种
const conditionListSchema = z.preprocess(
  (v) => {
    if (v === undefined || v === '') return undefined
    const raw = Array.isArray(v) ? v : String(v).split(',')
    return raw.map((s) => String(s).trim()).filter(Boolean)
  },
  z.array(z.enum(CONDITIONS, { errorMap: () => ({ message: '成色参数不合法' }) })).optional(),
)

// URL 里被清空的筛选项会以空串出现（?categoryId=），视同未传；
// 否则 z.coerce 会把空串转成 0 再被 positive() 拦下
const optionalIdSchema = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? undefined : v),
  z.coerce.number().int('筛选参数不合法').positive('筛选参数不合法').optional(),
)

// 布尔查询参数只认 1/0/true/false，避免 z.coerce.boolean() 把 'false' 当 true
const boolFlagSchema = z.preprocess(
  (v) => {
    if (v === undefined || v === '') return undefined
    if (v === '1' || v === 'true' || v === true) return true
    if (v === '0' || v === 'false' || v === false) return false
    return v
  },
  z.boolean({ invalid_type_error: '筛选参数不合法' }).optional(),
)

export const discoverItemsQuerySchema = z.object({
  categoryId: optionalIdSchema,
  stationId: optionalIdSchema,
  condition: conditionListSchema,
  keyword: z.string().trim().max(40, '关键词过长').optional(),
  onlyAvailable: boolFlagSchema,
  sort: z
    .enum(['latest', 'available', 'co2'], { errorMap: () => ({ message: '排序参数不合法' }) })
    .default('latest'),
  page: z.coerce.number().int('分页参数不合法').min(1, '分页参数不合法').default(1),
  size: z.coerce
    .number()
    .int('分页参数不合法')
    .min(1, '分页参数不合法')
    .max(48, '每页最多 48 条')
    .default(12),
})

export const adminUsersQuerySchema = z.object({
  role: z.enum(['ALL', 'STUDENT', 'ADMIN']).default('ALL'),
  keyword: z.string().trim().max(40, '关键词过长').optional(),
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(50).default(10),
})

export const createAdminUserSchema = z.object({
  studentNo: z
    .string({ required_error: '请输入学号或账号' })
    .trim()
    .min(3, '账号至少 3 位')
    .max(20, '账号最多 20 位')
    .regex(/^[A-Za-z0-9_]+$/, '账号仅支持字母、数字或下划线'),
  name: z
    .string({ required_error: '请输入姓名' })
    .trim()
    .min(1, '请输入姓名')
    .max(20, '姓名最多 20 字'),
  role: z.enum(['STUDENT', 'ADMIN']).default('STUDENT'),
  building: z.string().trim().max(30, '宿舍楼最多 30 字').optional(),
  phone: z.string().trim().max(20, '联系方式最多 20 位').optional(),
})

export const markNotificationReadSchema = z.object({
  id: z.number().int().positive().optional(),
})

export type ReserveInput = z.infer<typeof reserveSchema>
export type RedeemInput = z.infer<typeof redeemSchema>
export type AdminItemsQuery = z.infer<typeof adminItemsQuerySchema>
export type DiscoverItemsQuery = z.infer<typeof discoverItemsQuerySchema>
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>
export type CreateAdminUserInput = z.infer<typeof createAdminUserSchema>
