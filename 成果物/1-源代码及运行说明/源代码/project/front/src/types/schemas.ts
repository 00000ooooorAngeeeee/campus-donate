// 前后端共用的入参 schema：前端字段校验与后端兜底都 import 这一份，
// 文案只维护一套，改最小长度/措辞时两边同时生效。
// 只依赖 zod，不引用任何 Vue/DOM，后端可以直接从相对路径导入。
import { z } from 'zod'

export const conditionSchema = z.enum(['NEW', 'GOOD', 'USABLE'], {
  errorMap: () => ({ message: '请选择成色，成色会影响领取意愿' }),
})
export type Condition = z.infer<typeof conditionSchema>

export const loginSchema = z.object({
  studentNo: z
    .string({ required_error: '请输入学号或管理员账号' })
    .trim()
    .min(3, '账号长度至少 3 位，请输入完整学号')
    .max(20, '账号长度不超过 20 位')
    .regex(/^[A-Za-z0-9]+$/, '账号仅支持字母与数字，请检查是否混入空格或符号'),
  password: z
    .string({ required_error: '请输入密码' })
    .min(1, '请输入密码')
    .max(64, '密码长度不正确，请确认输入'),
})
export type LoginInput = z.infer<typeof loginSchema>

export const donateItemSchema = z.object({
  title: z
    .string({ required_error: '请填写物品标题' })
    .trim()
    .min(4, '标题至少 4 个字，请写清物品名称与规格')
    .max(40, '标题不超过 40 个字，请精简后重试'),
  categoryId: z
    .number({
      required_error: '请选择品类，领取者要靠它找到物品',
      invalid_type_error: '请选择品类',
    })
    .int('请选择品类')
    .positive('请选择品类，领取者要靠它找到物品'),
  condition: conditionSchema,
  totalQty: z
    .number({ required_error: '请填写数量', invalid_type_error: '数量必须为整数' })
    .int('数量必须为整数')
    .min(1, '数量至少 1 件')
    .max(20, '数量需在 1—20 件之间，超过建议分批提交'),
  stationId: z
    .number({
      required_error: '请选择送达驿站，审核通过后需把实物送过去',
      invalid_type_error: '请选择送达驿站',
    })
    .int('请选择送达驿站')
    .positive('请选择送达驿站，审核通过后需把实物送过去'),
  description: z
    .string({ required_error: '请填写物品描述' })
    .trim()
    .min(10, '描述至少 10 个字，需说明使用痕迹与缺失配件')
    .max(200, '描述不超过 200 个字，请精简后重试'),
  images: z
    .array(z.string().regex(/^[A-Za-z0-9-]+\.(jpg|jpeg|png|webp)$/, '图片地址不合法，请重新上传'))
    .max(6, '最多上传 6 张图片')
    .default([]),
})
export type DonateItemInput = z.infer<typeof donateItemSchema>

export const rejectSchema = z.object({
  reason: z
    .string({ required_error: '请填写驳回原因' })
    .trim()
    .min(5, '驳回原因至少 5 个字，请说明需要修改什么')
    .max(200, '驳回原因不超过 200 个字'),
})
export type RejectInput = z.infer<typeof rejectSchema>

export const receiveSchema = z.object({
  actualQty: z
    .number({ required_error: '请填写实收数量', invalid_type_error: '数量必须为整数' })
    .int('数量必须为整数')
    .min(1, '实收数量至少 1 件，若为空请走退回流程')
    .max(999, '实收数量过大，请人工核对后再提交'),
})
export type ReceiveInput = z.infer<typeof receiveSchema>
