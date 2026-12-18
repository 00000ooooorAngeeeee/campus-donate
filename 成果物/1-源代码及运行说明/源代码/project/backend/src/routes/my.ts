// 个人记录接口（挂载于 /api/my）：只返回当前登录学生自己的数据。
// 一次请求返回一个 Tab 的全部内容，不做分页——课程数据量小，避免多一层参数。
import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { ok } from '../lib/response'
import { requireAuth } from '../middleware/auth'
import { requireRole } from '../middleware/role'
import { validate } from '../middleware/validate'
import { markNotificationReadSchema } from '../lib/schema'
import { sweepExpired } from '../lib/expire'

const router = Router()
router.use(requireAuth, requireRole('STUDENT'))

/** 解析 Item.imagesJson；脏数据不拖垮整页列表 */
function parseImages(json: string): string[] {
  try {
    const arr = JSON.parse(json)
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

// 我捐的：按提交时间倒序，余量仍由三个事实字段派生（架构文档 §4.1）
router.get('/donations', async (req, res, next) => {
  try {
    const rows = await prisma.item.findMany({
      where: { donorId: req.user!.id },
      orderBy: { submittedAt: 'desc' },
      include: { station: { select: { name: true } } },
    })

    res.json(
      ok(
        rows.map((r) => ({
          id: r.id,
          title: r.title,
          status: r.status,
          totalQty: r.totalQty,
          collectedQty: r.collectedQty,
          available: r.totalQty - r.reservedQty - r.collectedQty,
          rejectReason: r.rejectReason,
          submittedAt: r.submittedAt,
          stationName: r.station.name,
          images: parseImages(r.imagesJson),
        })),
      ),
    )
  } catch (e) {
    next(e)
  }
})

// 我领的：先做本人范围的惰性超时回收，列表里才是"当前有效"的状态
router.get('/reservations', async (req, res, next) => {
  try {
    const userId = req.user!.id
    await sweepExpired('user', userId)

    const rows = await prisma.reservation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        item: {
          select: { id: true, title: true, station: { select: { name: true } } },
        },
      },
    })

    res.json(
      ok(
        rows.map((r) => ({
          id: r.id,
          itemId: r.itemId,
          code: r.code,
          qty: r.qty,
          expireAt: r.expireAt,
          status: r.status,
          itemTitle: r.item.title,
          stationName: r.item.station.name,
        })),
      ),
    )
  } catch (e) {
    next(e)
  }
})

// 我的收藏：同步执行一次全量过期扫描，确保看到的余量是真实可用的
router.get('/watches', async (req, res, next) => {
  try {
    await sweepExpired('all')
    const rows = await prisma.itemWatch.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        item: {
          include: {
            category: { select: { name: true } },
            station: { select: { name: true } },
          },
        },
      },
    })

    res.json(
      ok(
        rows.map((w) => ({
          itemId: w.itemId,
          title: w.item.title,
          status: w.item.status,
          condition: w.item.condition,
          categoryName: w.item.category.name,
          stationName: w.item.station.name,
          totalQty: w.item.totalQty,
          available: w.item.totalQty - w.item.reservedQty - w.item.collectedQty,
          images: parseImages(w.item.imagesJson),
          watchedAt: w.createdAt,
        })),
      ),
    )
  } catch (e) {
    next(e)
  }
})

// 站内通知：读前先触发惰性超时扫描，让刚超时释放的物品立刻产生通知
router.get('/notifications', async (req, res, next) => {
  try {
    await sweepExpired('all')
    const userId = req.user!.id
    const [list, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 50,
      }),
      prisma.notification.count({ where: { userId, readAt: null } }),
    ])

    res.json(
      ok({
        list: list.map((n) => ({
          id: n.id,
          itemId: n.itemId,
          type: n.type,
          title: n.title,
          content: n.content,
          readAt: n.readAt,
          createdAt: n.createdAt,
        })),
        unreadCount,
      }),
    )
  } catch (e) {
    next(e)
  }
})

router.post(
  '/notifications/read',
  validate({ body: markNotificationReadSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.id
      const { id } = req.body as { id?: number }
      await prisma.notification.updateMany({
        where: {
          userId,
          readAt: null,
          ...(id ? { id } : {}),
        },
        data: { readAt: new Date() },
      })
      const unreadCount = await prisma.notification.count({ where: { userId, readAt: null } })
      res.json(ok({ unreadCount }))
    } catch (e) {
      next(e)
    }
  },
)

export default router
