// 发现页公开接口（挂载于 /api）：GET /items 只暴露在架批次。
// 余量一律由三个事实字段派生（架构文档 §4.1）；排序依赖派生余量与碳因子，
// SQLite 无法按表达式排序，数据量在百条以内，改为服务端内存排序后切片，
// 分页边界仍由服务端决定，前端拿到的是一页结果而不是全量。
import { Router } from 'express'
import type { Request, Response } from 'express'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { prisma } from '../lib/prisma'
import { ok } from '../lib/response'
import { BizError, ERR } from '../lib/errors'
import { discoverItemsQuerySchema, donateItemSchema, type DonateItemInput } from '../lib/schema'
import { validate } from '../middleware/validate'
import { optionalAuth, requireAuth } from '../middleware/auth'
import { requireRole } from '../middleware/role'
import { sweepExpired } from '../lib/expire'
import { CONFIG_KEYS, getConfigInt } from '../lib/config'

const router = Router()

/** 履历动作 → 用户可读文案；未知动作兜底，避免日志表新增取值后页面出现空白 */
const ACTION_LABELS: Record<string, string> = {
  SUBMIT: '提交捐赠',
  APPROVE: '审核通过',
  REJECT: '驳回',
  RESUBMIT: '编辑重提',
  RECEIVE: '收货入库',
  QTY_ADJUST: '数量修正',
  OFFLINE: '下架',
  CLOSE: '领完完结',
  RESERVE: '被预约',
  COLLECT: '核销出库',
  CANCEL: '取消预约',
  EXPIRE: '超时回收',
  CANCEL_BY_OFFLINE: '下架取消',
}

/** 解析 Item.imagesJson；脏数据时不让整页 500 */
function parseImages(json: string): string[] {
  try {
    const arr = JSON.parse(json)
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

router.get('/items', validate({ query: discoverItemsQuerySchema }), async (req, res, next) => {
  try {
    const { categoryId, stationId, condition, keyword, onlyAvailable, sort, page, size } =
      req.query as unknown as {
        categoryId?: number
        stationId?: number
        condition?: string[]
        keyword?: string
        onlyAvailable?: boolean
        sort: 'latest' | 'available' | 'co2'
        page: number
        size: number
      }

    const where: {
      status: string
      categoryId?: number
      stationId?: number
      condition?: { in: string[] }
      OR?: Array<{ title: { contains: string } } | { description: { contains: string } }>
    } = { status: 'ON_SHELF' }
    if (categoryId) where.categoryId = categoryId
    if (stationId) where.stationId = stationId
    if (condition?.length) where.condition = { in: condition }
    if (keyword) {
      // 搜索同时匹配标题与描述（原型 02 筛选区）
      where.OR = [{ title: { contains: keyword } }, { description: { contains: keyword } }]
    }

    const [rows, categories, stations, collected] = await Promise.all([
      prisma.item.findMany({
        where,
        include: {
          category: { select: { name: true, weightPerUnitKg: true, co2FactorPerKg: true } },
          station: { select: { name: true } },
        },
      }),
      // 筛选下拉随列表返回：字典接口尚未实现时页面也能独立跑通，
      // 与后台列表"一个接口返回一页所需数据"的策略保持一致
      prisma.category.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          icon: true,
          weightPerUnitKg: true,
          co2FactorPerKg: true,
          sortOrder: true,
        },
      }),
      prisma.station.findMany({
        where: { active: true },
        orderBy: { id: 'asc' },
        select: { id: true, name: true, address: true, openHours: true, contactPhone: true },
      }),
      // 运营位上的累计数据：已核销件数按品类碳因子折算，只算真正被领走的量
      prisma.item.findMany({
        where: { collectedQty: { gt: 0 } },
        select: {
          collectedQty: true,
          category: { select: { weightPerUnitKg: true, co2FactorPerKg: true } },
        },
      }),
    ])

    const mapped = rows.map((r) => {
      const available = r.totalQty - r.reservedQty - r.collectedQty
      return {
        id: r.id,
        title: r.title,
        categoryName: r.category.name,
        condition: r.condition,
        images: parseImages(r.imagesJson),
        available,
        totalQty: r.totalQty,
        stationName: r.station.name,
        submittedAt: r.submittedAt.getTime(),
        co2: r.totalQty * r.category.weightPerUnitKg * r.category.co2FactorPerKg,
      }
    })

    // "仅看有货"在派生余量之后过滤，不能写进 where（余量不落库）
    const visible = onlyAvailable ? mapped.filter((r) => r.available > 0) : mapped
    if (sort === 'available') {
      visible.sort((a, b) => b.available - a.available || b.submittedAt - a.submittedAt)
    } else if (sort === 'co2') {
      visible.sort((a, b) => b.co2 - a.co2 || b.submittedAt - a.submittedAt)
    } else {
      visible.sort((a, b) => b.submittedAt - a.submittedAt)
    }

    const total = visible.length
    const list = visible.slice((page - 1) * size, page * size).map((r) => ({
      id: r.id,
      title: r.title,
      categoryName: r.categoryName,
      condition: r.condition,
      images: r.images,
      available: r.available,
      totalQty: r.totalQty,
      stationName: r.stationName,
    }))

    let circulatedPieces = 0
    let co2SavedKg = 0
    for (const row of collected) {
      circulatedPieces += row.collectedQty
      co2SavedKg += row.collectedQty * row.category.weightPerUnitKg * row.category.co2FactorPerKg
    }

    res.json(
      ok({
        list,
        total,
        page,
        size,
        categories,
        stations,
        summary: { circulatedPieces, co2SavedKg: Math.round(co2SavedKg * 10) / 10 },
      }),
    )
  } catch (e) {
    next(e)
  }
})

// 详情 + 流转履历（GET /api/items/:id）。公开可读，未登录也能看；
// 履历只出角色不出人名：查询层就不 select 姓名/学号，从根上避免脱敏写漏。
router.get('/items/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) throw new BizError(ERR.NOT_FOUND, '物品不存在')

    // 读详情前的惰性回收：过期预约的占用必须先归还，余量才是真的（架构文档 §4.3）
    await sweepExpired('item', id)

    const [item, watchCount, myWatch] = await Promise.all([
      prisma.item.findUnique({
        where: { id },
        include: {
          category: { select: { id: true, name: true, weightPerUnitKg: true, co2FactorPerKg: true } },
          station: { select: { id: true, name: true, address: true, openHours: true } },
          logs: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            include: { operator: { select: { role: true } } },
          },
        },
      }),
      prisma.itemWatch.count({ where: { itemId: id } }),
      req.user?.role === 'STUDENT'
        ? prisma.itemWatch.findUnique({
            where: { userId_itemId: { userId: req.user.id, itemId: id } },
            select: { id: true },
          })
        : Promise.resolve(null),
    ])
    if (!item) throw new BizError(ERR.NOT_FOUND, '物品不存在')

    const [ttlDays, maxPending] = await Promise.all([
      getConfigInt(CONFIG_KEYS.ttlDays, 3),
      getConfigInt(CONFIG_KEYS.maxPending, 2),
    ])
    const available = item.totalQty - item.reservedQty - item.collectedQty

    res.json(
      ok({
        id: item.id,
        title: item.title,
        description: item.description,
        code: item.code,
        condition: item.condition,
        status: item.status,
        images: parseImages(item.imagesJson),
        totalQty: item.totalQty,
        reservedQty: item.reservedQty,
        collectedQty: item.collectedQty,
        available,
        watched: Boolean(myWatch),
        watchCount,
        // 驳回原因只对已驳回批次有值；前端据此展示修改横幅
        rejectReason: item.rejectReason,
        category: { id: item.category.id, name: item.category.name },
        station: item.station,
        co2SavedKg:
          Math.round(
            item.totalQty * item.category.weightPerUnitKg * item.category.co2FactorPerKg * 10,
          ) / 10,
        submittedAt: item.submittedAt,
        shelfAt: item.shelfAt,
        policy: { ttlDays, maxPending },
        logs: item.logs.map((l) => ({
          action: l.action,
          actionLabel: ACTION_LABELS[l.action] ?? '流转记录',
          qty: l.qty,
          createdAt: l.createdAt,
          operatorRole: l.operator.role,
          // 学生与匿名访客看到的是角色称谓；管理员也不给姓名，履历页无需展示个人身份
          operatorName: l.operator.role === 'ADMIN' ? '驿站管理员' : '某同学',
          // 备注是履历的信息主体（驳回原因、数量修正差额），必须随履历返回
          note: l.note,
        })),
      }),
    )
  } catch (e) {
    next(e)
  }
})

// ---------------------------------------------------------------- 收藏关注（余量释放/领完通知）

router.post('/items/:id/watch', requireAuth, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) throw new BizError(ERR.NOT_FOUND, '物品不存在')
    const item = await prisma.item.findUnique({ where: { id }, select: { status: true } })
    if (!item) throw new BizError(ERR.NOT_FOUND, '物品不存在')
    if (item.status !== 'ON_SHELF') {
      throw new BizError(ERR.BAD_STATE, '仅在架物品可以收藏关注')
    }

    await prisma.itemWatch.upsert({
      where: { userId_itemId: { userId: req.user!.id, itemId: id } },
      update: {},
      create: { userId: req.user!.id, itemId: id },
    })
    const watchCount = await prisma.itemWatch.count({ where: { itemId: id } })
    res.json(ok({ watched: true, watchCount }))
  } catch (e) {
    next(e)
  }
})

router.delete('/items/:id/watch', requireAuth, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) throw new BizError(ERR.NOT_FOUND, '物品不存在')

    await prisma.itemWatch.deleteMany({
      where: { userId: req.user!.id, itemId: id },
    })
    const watchCount = await prisma.itemWatch.count({ where: { itemId: id } })
    res.json(ok({ watched: false, watchCount }))
  } catch (e) {
    next(e)
  }
})

// ---------------------------------------------------------------- 图片上传

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads')
const ALLOWED_IMAGE = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      // uploads/ 被 gitignore，换机器部署时目录可能不存在，每次上传前兜底创建
      if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true })
      cb(null, UPLOAD_DIR)
    },
    filename: (_req, file, cb) => {
      // UUID 命名：避免中文原名与重名覆盖，也不把用户本地路径带进服务端
      cb(null, `${randomUUID()}.${ALLOWED_IMAGE.get(file.mimetype) ?? 'jpg'}`)
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE.has(file.mimetype)) {
      cb(new BizError(ERR.FILE, '仅支持 JPG / PNG / WebP 图片'))
      return
    }
    cb(null, true)
  },
})

// backend 目录自带一份 @types/express，与根目录 @types/multer 引用的 express 类型
// 不是同一个实体；运行时就是同一个请求对象，这里做一次显式类型收窄，避免误判
const singleFileUpload = upload.single('file') as unknown as (
  req: Request,
  res: Response,
  callback: (error?: unknown) => void,
) => void

router.post('/upload', requireAuth, (req, res, next) => {
  singleFileUpload(req, res, (err: unknown) => {
    if (err instanceof BizError) {
      next(err)
      return
    }
    if (err) {
      // multer 的错误码是英文常量，这里翻译成能直接展示的中文
      const tooLarge = (err as { code?: string }).code === 'LIMIT_FILE_SIZE'
      next(new BizError(ERR.FILE, tooLarge ? '图片不能超过 5MB' : '图片上传失败，请重试'))
      return
    }
    if (!req.file) {
      next(new BizError(ERR.PARAM, '请选择要上传的图片'))
      return
    }
    // imagesJson 存文件名（后台列表按 /uploads/ 前缀拼地址），url 供前端预览
    res.json(ok({ url: `/uploads/${req.file.filename}`, fileName: req.file.filename }))
  })
})

// ---------------------------------------------------------------- 捐赠登记

/** 品类/驿站可能在下拉加载后被停用，提前给出可读原因而不是落到外键异常 */
async function assertDonateRefs(categoryId: number, stationId: number): Promise<void> {
  const [category, station] = await Promise.all([
    prisma.category.findFirst({ where: { id: categoryId, active: true }, select: { id: true } }),
    prisma.station.findFirst({ where: { id: stationId, active: true }, select: { id: true } }),
  ])
  if (!category) throw new BizError(ERR.PARAM, '所选品类不存在或已停用')
  if (!station) throw new BizError(ERR.PARAM, '所选驿站不存在或已停用')
}

router.post(
  '/items',
  requireAuth,
  requireRole('STUDENT'),
  validate({ body: donateItemSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as DonateItemInput
      await assertDonateRefs(body.categoryId, body.stationId)
      const userId = req.user!.id

      // 批次与首条履历同事务：只建批次不写 SUBMIT，履历时间轴会缺起点
      const created = await prisma.$transaction(async (tx) => {
        const item = await tx.item.create({
          data: {
            title: body.title,
            description: body.description,
            categoryId: body.categoryId,
            stationId: body.stationId,
            condition: body.condition,
            totalQty: body.totalQty,
            imagesJson: JSON.stringify(body.images),
            status: 'PENDING',
            donorId: userId,
          },
        })
        await tx.itemLog.create({
          data: {
            itemId: item.id,
            scope: 'BATCH',
            action: 'SUBMIT',
            qty: body.totalQty,
            toStatus: 'PENDING',
            operatorId: userId,
          },
        })
        return item
      })

      res.json(ok({ id: created.id }))
    } catch (e) {
      next(e)
    }
  },
)

// 驳回后修改重提：仅本人、仅 REJECTED 可改，改完回到 PENDING 重新排队审核
router.patch(
  '/items/:id',
  requireAuth,
  requireRole('STUDENT'),
  validate({ body: donateItemSchema }),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id)
      if (!Number.isInteger(id) || id <= 0) throw new BizError(ERR.NOT_FOUND, '物品不存在')
      const body = req.body as DonateItemInput
      const userId = req.user!.id

      const item = await prisma.item.findUnique({
        where: { id },
        select: { status: true, donorId: true, rejectReason: true },
      })
      if (!item) throw new BizError(ERR.NOT_FOUND, '物品不存在')
      if (item.donorId !== userId) throw new BizError(ERR.FORBIDDEN, '只能修改自己提交的捐赠')
      if (item.status !== 'REJECTED')
        throw new BizError(ERR.BAD_STATE, '仅已驳回的批次可以修改重提')

      await assertDonateRefs(body.categoryId, body.stationId)
      const oldReason = item.rejectReason ?? '未填写原因'

      await prisma.$transaction(async (tx) => {
        // 条件更新兜底并发：两个标签页同时重提，只允许一次生效
        const moved = await tx.item.updateMany({
          where: { id, donorId: userId, status: 'REJECTED' },
          data: {
            title: body.title,
            description: body.description,
            categoryId: body.categoryId,
            stationId: body.stationId,
            condition: body.condition,
            totalQty: body.totalQty,
            imagesJson: JSON.stringify(body.images),
            status: 'PENDING',
            // 原因转存进 RESUBMIT 日志，字段清空避免待审核批次继续展示旧驳回原因
            rejectReason: null,
            // 重提等于重新排队：刷新提交时间，管理员按先来后到处理
            submittedAt: new Date(),
          },
        })
        if (moved.count === 0) throw new BizError(ERR.BAD_STATE, '批次状态已变化，请刷新后重试')

        await tx.itemLog.create({
          data: {
            itemId: id,
            scope: 'BATCH',
            action: 'RESUBMIT',
            qty: body.totalQty,
            fromStatus: 'REJECTED',
            toStatus: 'PENDING',
            operatorId: userId,
            note: `原驳回原因：${oldReason}`,
          },
        })
      })

      res.json(ok({ id, status: 'PENDING' }))
    } catch (e) {
      next(e)
    }
  },
)

export default router
