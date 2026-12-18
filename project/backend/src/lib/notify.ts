// 站内通知写入助手：在同一 Prisma 事务内批量通知关注了某件物品的同学
import type { Prisma } from '@prisma/client'

export type NotificationType = 'ITEM_RELEASED' | 'ITEM_COLLECTED_OUT'

interface NotifyWatchersParams {
  itemId: number
  itemTitle: string
  type: NotificationType
  releasedQty?: number
  reason?: 'CANCEL' | 'EXPIRE'
  excludeUserId?: number
}

/**
 * 为关注了指定物品的学生批量写入通知（跳过操作者本人）。
 * 必须在状态流转同一事务内调用，保证状态释放/领完与通知同成同败。
 */
export async function notifyItemWatchers(
  tx: Prisma.TransactionClient,
  params: NotifyWatchersParams,
): Promise<number> {
  const { itemId, itemTitle, type, releasedQty, reason, excludeUserId } = params

  const watchers = await tx.itemWatch.findMany({
    where: {
      itemId,
      ...(excludeUserId ? { userId: { not: excludeUserId } } : {}),
    },
    select: { userId: true },
  })
  if (watchers.length === 0) return 0

  const qtyText = releasedQty ?? 1
  let title = ''
  let content = ''

  if (type === 'ITEM_RELEASED') {
    title = '关注的物品已释放余量'
    content =
      reason === 'EXPIRE'
        ? `你关注的「${itemTitle}」有预约已超时未取，已自动释放 ${qtyText} 件可预约，快去看看吧！`
        : `你关注的「${itemTitle}」有预约被取消，已释放 ${qtyText} 件可预约，快去看看吧！`
  } else {
    title = '关注的物品已被领走'
    content = `你关注的「${itemTitle}」已被其他同学核销领完，去发现页看看其他闲置吧。`
  }

  await tx.notification.createMany({
    data: watchers.map((w) => ({
      userId: w.userId,
      itemId,
      type,
      title,
      content,
    })),
  })

  return watchers.length
}
