// 入参 zod schema：前后端共用同一份校验规则（前端副本在 front/src/types/），
// 错误文案直接写给用户看，而不是 "格式不正确" 这类无信息量提示
import { z } from 'zod'
import { CONDITIONS } from './constants'

export const loginSchema = z.object({
  // admin 账号本身只有 5 位，所以下限放到 3 而不是原型里的 6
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

export const reserveSchema = z.object({
  // 上界 20 与"单批次 ≤20 件"的假设 A-02 对齐，可用量余量由条件更新兜底
  qty: z
    .number({ required_error: '数量必须为整数', invalid_type_error: '数量必须为整数' })
    .int('数量必须为整数')
    .min(1, '数量至少为 1 件')
    .max(20, '单次最多预约 20 件'),
})

export const rejectSchema = z.object({
  // 业务规则：驳回必须填原因（≥5 字），否则捐赠人无法知道怎么改
  reason: z
    .string({ required_error: '请填写驳回原因' })
    .trim()
    .min(5, '驳回原因至少 5 个字')
    .max(200, '驳回原因不超过 200 字'),
})

export const receiveSchema = z.object({
  actualQty: z
    .number({ required_error: '请填写实收数量', invalid_type_error: '数量必须为整数' })
    .int('数量必须为整数')
    .min(1, '数量必须 ≥1')
    .max(999, '数量过大，请人工核对'),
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
const boolFlagSchema = z.preprocess((v) => {
  if (v === undefined || v === '') return undefined
  if (v === '1' || v === 'true' || v === true) return true
  if (v === '0' || v === 'false' || v === false) return false
  return v
}, z.boolean({ invalid_type_error: '筛选参数不合法' }).optional())

export const discoverItemsQuerySchema = z.object({
  categoryId: optionalIdSchema,
  stationId: optionalIdSchema,
  condition: conditionListSchema,
  keyword: z.string().trim().max(40, '关键词过长').optional(),
  onlyAvailable: boolFlagSchema,
  sort: z
    .enum(['latest', 'available', 'co2'], { errorMap: () => ({ message: '排序参数不合法' }) })
    .default('latest'),
  page: z.coerce
    .number()
    .int('分页参数不合法')
    .min(1, '分页参数不合法')
    .default(1),
  size: z.coerce
    .number()
    .int('分页参数不合法')
    .min(1, '分页参数不合法')
    .max(48, '每页最多 48 条')
    .default(12),
})

// 捐赠登记入参：前端表单用同一份规则做字段级校验（front/src/types/ 有同名 schema），
// 所以文案必须写成可直接展示给学生的中文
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
  condition: z.enum(CONDITIONS, { errorMap: () => ({ message: '请选择成色' }) }),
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
  // 只收上传接口生成的文件名，挡住外部 URL 与路径穿越
  images: z
    .array(z.string().regex(/^[A-Za-z0-9-]+\.(jpg|jpeg|png|webp)$/, '图片地址不合法'))
    .max(6, '最多上传 6 张图片')
    .default([]),
})

export type LoginInput = z.infer<typeof loginSchema>
export type ReserveInput = z.infer<typeof reserveSchema>
export type RejectInput = z.infer<typeof rejectSchema>
export type ReceiveInput = z.infer<typeof receiveSchema>
export type RedeemInput = z.infer<typeof redeemSchema>
export type AdminItemsQuery = z.infer<typeof adminItemsQuerySchema>
export type DiscoverItemsQuery = z.infer<typeof discoverItemsQuerySchema>
export type DonateItemInput = z.infer<typeof donateItemSchema>
