// 个人记录接口（挂载于 /api/my）：只返回当前登录学生自己的数据。
// 一次请求返回一个 Tab 的全部内容，不做分页——课程数据量小，避免多一层参数。
import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { ok } from '../lib/response'
import { requireAuth } from '../middleware/auth'
import { requireRole } from '../middleware/role'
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

export default router
