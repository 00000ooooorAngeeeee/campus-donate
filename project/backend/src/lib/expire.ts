// 惰性超时回收：不跑定时任务（进程重启会漏跑、答辩现场不可复现），
// 只在「读我的预约 / 读物品详情 / 核销前」三个入口各扫一次。
// 扫描范围限定在当前用户或当前批次，代价是一次小查询。
import { prisma } from './prisma'
import { notifyItemWatchers } from './notify'

export type SweepScope = 'user' | 'item' | 'all'

/**
 * 把 now > expireAt 且 status = PENDING 的预约置为 EXPIRED，
 * 归还 reservedQty，并逐条写 ItemLog(EXPIRE) 并通知关注了该物品的同学。
 * 幂等：已是 EXPIRED 的不会再次命中。
 */
export async function sweepExpired(scope: SweepScope, ref?: number): Promise<number> {
  const where: {
    status: string
    expireAt: { lt: Date }
    userId?: number
    itemId?: number
  } = { status: 'PENDING', expireAt: { lt: new Date() } }
  if (scope === 'user' && ref) where.userId = ref
  if (scope === 'item' && ref) where.itemId = ref

  const expired = await prisma.reservation.findMany({
    where,
    include: { item: { select: { title: true, status: true } } },
  })
  let processed = 0
  for (const r of expired) {
    const done = await prisma.$transaction(async (tx) => {
      const moved = await tx.reservation.updateMany({
        where: { id: r.id, status: 'PENDING' },
        data: {
          status: 'EXPIRED',
          cancelReason: '超时回收',
          // 用过期时刻而非回收时刻，履历时间轴上更符合直觉
          cancelledAt: r.expireAt,
        },
      })
      if (moved.count === 0) return false

      await tx.item.update({
        where: { id: r.itemId },
        data: { reservedQty: { decrement: r.qty } },
      })
      await tx.itemLog.create({
        data: {
          itemId: r.itemId,
          reservationId: r.id,
          scope: 'RESERVATION',
          action: 'EXPIRE',
          qty: r.qty,
          fromStatus: 'PENDING',
          toStatus: 'EXPIRED',
          operatorId: r.userId,
          note: `超时回收，归还 ${r.qty} 件`,
          createdAt: r.expireAt,
        },
      })
      if (r.item.status === 'ON_SHELF') {
        await notifyItemWatchers(tx, {
          itemId: r.itemId,
          itemTitle: r.item.title,
          type: 'ITEM_RELEASED',
          releasedQty: r.qty,
          reason: 'EXPIRE',
          excludeUserId: r.userId,
        })
      }
      return true
    })
    if (done) processed += 1
  }
  return processed
}
