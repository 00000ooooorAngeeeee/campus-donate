// 管理端统计看板（F7 / S3-12）
//   GET /api/admin/stats/overview?range=quarter
// 设计要点：
//   1. 一次请求返回全部指标，聚合全部下推到 SQL（$queryRaw / aggregate），
//      前端只做格式化展示，不做任何二次计算——保证汇报引用的数字与库一致；
//   2. 时间范围本期只支持「本季度」，不提供自定义区间（P1 范围外）；
//   3. 环比统一以「上季度」为基准，口径写在各指标注释里。
import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { BizError, ERR } from '../lib/errors'
import { ok } from '../lib/response'
import { requireAuth } from '../middleware/auth'
import { requireRole } from '../middleware/role'

const router = Router()
// 先解析 token 再校验角色，与 /api/admin 其余路由保持一致
router.use(requireAuth, requireRole('ADMIN'))

const DAY_MS = 24 * 60 * 60 * 1000
/** 滞销判定：在架超过 30 天且未被核销（原型 08 交互说明第 6 条） */
const STALE_DAYS = 30
const STALE_LIMIT = 5
/** 月度流转量展示近 6 个月（含当月） */
const FLOW_MONTHS = 6
/** 环图配色：与原型 08 的色序一致；第 7 个品类起循环取色 */
const RING_COLORS = ['#2F7D4F', '#4E9A6B', '#7FBF95', '#E8833A', '#EBA96F', '#CFCFC6']

// ---------------------------------------------------------------- 工具函数

/** 季度起点；offsetQuarters=-1 表示上季度 */
function quarterStart(offsetQuarters = 0): Date {
  const now = new Date()
  return new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + offsetQuarters * 3, 1)
}

/** 季度终点（不含）；Date 构造函数会自动进位到下一年的正确月份 */
function quarterEnd(start: Date): Date {
  return new Date(start.getFullYear(), start.getMonth() + 3, 1)
}

function quarterLabel(start: Date): string {
  return `${start.getFullYear()} 年第 ${Math.floor(start.getMonth() / 3) + 1} 季度`
}

/** 本地时区的 YYYY-MM，用于对上 SQL 里按本地时区分组的月份 */
function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function toNum(v: unknown): number {
  // SQLite 的 COUNT/SUM(整数) 经 Prisma 会返回 BigInt，统一收敛为 number
  if (v === null || v === undefined) return 0
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

/** 环比百分比；上期为 0 时无意义，返回 null，由前端显示「—」 */
function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

/**
 * 占比取整后仍要保证合计 100%。
 * 用最大余数法把舍入误差分配给余数最大的项，避免出现 99% / 101%。
 */
function distributePercent(counts: number[]): number[] {
  const total = counts.reduce((sum, c) => sum + c, 0)
  if (total <= 0) return counts.map(() => 0)
  const raw = counts.map((c) => (c / total) * 100)
  const percents = raw.map((v) => Math.floor(v))
  let rest = 100 - percents.reduce((sum, v) => sum + v, 0)
  const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac)
  for (let k = 0; rest > 0; k += 1, rest -= 1) {
    percents[order[k % order.length].i] += 1
  }
  return percents
}

// ---------------------------------------------------------------- 看板数据

router.get('/overview', async (req, res, next) => {
  try {
    const range = String(req.query.range ?? 'quarter')
    if (range !== 'quarter') {
      throw new BizError(ERR.PARAM, '暂仅支持「本季度」统计，请使用 range=quarter')
    }

    const now = new Date()
    const nowMs = now.getTime()
    const qStart = quarterStart(0)
    const qEnd = quarterEnd(qStart)
    const prevQStart = quarterStart(-1)
    const prevQEnd = quarterEnd(prevQStart) // 上季度终点 = 本季起点
    const staleBeforeMs = nowMs - STALE_DAYS * DAY_MS
    const flowStart = new Date(now.getFullYear(), now.getMonth() - (FLOW_MONTHS - 1), 1)

    // 所有指标并行取数；每条 SQL 都只回聚合结果，不拉明细行
    const [
      categoryRows,
      monthlyRows,
      staleRows,
      funnelRows,
      onShelfCount,
      quarterCollectedAgg,
      prevCollectedAgg,
      avgRow,
      prevAvgRow,
      flowRows,
      carbonRow,
      quarterCarbonRow,
      prevCarbonRow,
      categories,
    ] = await Promise.all([
      // ① 品类分布：按已核销件数（只统计确实有核销的品类）
      prisma.$queryRaw<{ name: string; count: number | bigint }[]>`
        SELECT c.name AS name, SUM(i.collectedQty) AS count
        FROM Item i
        JOIN Category c ON c.id = i.categoryId
        WHERE i.collectedQty > 0
        GROUP BY i.categoryId
        ORDER BY count DESC, c.sortOrder ASC`,

      // ② 月度流转量：按核销时间（collectedAt）落在哪个月分组；SQLite 存的是毫秒时间戳
      prisma.$queryRaw<{ ym: string; count: number | bigint }[]>`
        SELECT strftime('%Y-%m', r.collectedAt / 1000, 'unixepoch', 'localtime') AS ym,
               SUM(r.qty) AS count
        FROM Reservation r
        WHERE r.status = 'COLLECTED'
          AND r.collectedAt IS NOT NULL
          AND r.collectedAt >= ${flowStart.getTime()}
        GROUP BY ym`,

      // ③ 滞销：在架 >30 天且 collectedQty = 0，最久未动的排在前面
      prisma.$queryRaw<
        {
          id: number
          title: string
          categoryName: string
          available: number
          days: number | bigint
        }[]
      >`
        SELECT i.id AS id,
               i.title AS title,
               c.name AS categoryName,
               (i.totalQty - i.reservedQty - i.collectedQty) AS available,
               CAST((${nowMs} - i.shelfAt) / ${DAY_MS} AS INTEGER) AS days
        FROM Item i
        JOIN Category c ON c.id = i.categoryId
        WHERE i.status = 'ON_SHELF'
          AND i.collectedQty = 0
          AND i.shelfAt IS NOT NULL
          AND i.shelfAt <= ${staleBeforeMs}
        ORDER BY i.shelfAt ASC
        LIMIT ${STALE_LIMIT}`,

      // ④ 转化漏斗：五段均为「批次数」，用 DISTINCT 避免一条批次多次预约被重复计数
      prisma.$queryRaw<
        {
          submitted: number | bigint
          approved: number | bigint
          shelved: number | bigint
          reserved: number | bigint
          collected: number | bigint
        }[]
      >`
        SELECT
          (SELECT COUNT(*) FROM Item) AS submitted,
          (SELECT COUNT(DISTINCT itemId) FROM ItemLog WHERE action = 'APPROVE') AS approved,
          (SELECT COUNT(*) FROM Item WHERE shelfAt IS NOT NULL) AS shelved,
          (SELECT COUNT(DISTINCT itemId) FROM Reservation) AS reserved,
          (SELECT COUNT(DISTINCT itemId) FROM Reservation WHERE status = 'COLLECTED') AS collected`,

      // ⑤ KPI：当前在架批次数
      prisma.item.count({ where: { status: 'ON_SHELF' } }),

      // ⑥ KPI：本季核销件数（以预约核销时间为准，避免把历史核销算进本季）
      prisma.reservation.aggregate({
        where: { status: 'COLLECTED', collectedAt: { gte: qStart, lt: qEnd } },
        _sum: { qty: true },
      }),

      // ⑦ KPI：上季核销件数（环比基准）
      prisma.reservation.aggregate({
        where: { status: 'COLLECTED', collectedAt: { gte: prevQStart, lt: prevQEnd } },
        _sum: { qty: true },
      }),

      // ⑧ KPI：当前在架批次的平均在架天数（天，保留 1 位）
      prisma.$queryRaw<{ avgDays: number | null }[]>`
        SELECT AVG((${nowMs} - i.shelfAt) / (${DAY_MS} * 1.0)) AS avgDays
        FROM Item i
        WHERE i.status = 'ON_SHELF' AND i.shelfAt IS NOT NULL`,

      // ⑨ 环比基准：上季初仍在架批次的平均在架天数
      //    「上季初在架」= 上季初之前上架、且上季初尚未完结/下架
      prisma.$queryRaw<{ avgDays: number | null }[]>`
        SELECT AVG((${prevQStart.getTime()} - i.shelfAt) / (${DAY_MS} * 1.0)) AS avgDays
        FROM Item i
        WHERE i.shelfAt IS NOT NULL
          AND i.shelfAt < ${prevQStart.getTime()}
          AND (i.closedAt IS NULL OR i.closedAt >= ${prevQStart.getTime()})
          AND NOT EXISTS (
            SELECT 1 FROM ItemLog l
            WHERE l.itemId = i.id AND l.action = 'OFFLINE' AND l.createdAt < ${prevQStart.getTime()}
          )`,

      // ⑩ 在架批次环比：本季入库 - 本季离架（下架 + 完结）= 净增
      prisma.$queryRaw<
        { received: number | bigint; offline: number | bigint; closed: number | bigint }[]
      >`
        SELECT
          (SELECT COUNT(*) FROM ItemLog WHERE action = 'RECEIVE' AND createdAt >= ${qStart.getTime()} AND createdAt < ${qEnd.getTime()}) AS received,
          (SELECT COUNT(*) FROM ItemLog WHERE action = 'OFFLINE' AND createdAt >= ${qStart.getTime()} AND createdAt < ${qEnd.getTime()}) AS offline,
          (SELECT COUNT(*) FROM ItemLog WHERE action = 'CLOSE' AND createdAt >= ${qStart.getTime()} AND createdAt < ${qEnd.getTime()}) AS closed`,

      // ⑪ 碳减排累计：Σ(单件估重 × 单位碳因子 × 已核销件数)，口径见附录 10
      prisma.$queryRaw<{ kg: number | null }[]>`
        SELECT SUM(i.collectedQty * c.weightPerUnitKg * c.co2FactorPerKg) AS kg
        FROM Item i
        JOIN Category c ON c.id = i.categoryId`,

      // ⑫ 碳减排环比：本季 / 上季核销部分
      prisma.$queryRaw<{ kg: number | null }[]>`
        SELECT SUM(r.qty * c.weightPerUnitKg * c.co2FactorPerKg) AS kg
        FROM Reservation r
        JOIN Item i ON i.id = r.itemId
        JOIN Category c ON c.id = i.categoryId
        WHERE r.status = 'COLLECTED' AND r.collectedAt >= ${qStart.getTime()} AND r.collectedAt < ${qEnd.getTime()}`,

      prisma.$queryRaw<{ kg: number | null }[]>`
        SELECT SUM(r.qty * c.weightPerUnitKg * c.co2FactorPerKg) AS kg
        FROM Reservation r
        JOIN Item i ON i.id = r.itemId
        JOIN Category c ON c.id = i.categoryId
        WHERE r.status = 'COLLECTED' AND r.collectedAt >= ${prevQStart.getTime()} AND r.collectedAt < ${prevQEnd.getTime()}`,

      // ⑬ 口径弹窗里的系数表（字典表，非明细）
      prisma.category.findMany({
        orderBy: { sortOrder: 'asc' },
        select: { name: true, weightPerUnitKg: true, co2FactorPerKg: true },
      }),
    ])

    // ---- 品类分布：颜色顺序与数组顺序一致，图例按同一数组渲染 ----
    const distributionCounts = categoryRows.map((r) => toNum(r.count))
    const distributionPercents = distributePercent(distributionCounts)
    const categoryDistribution = categoryRows.map((r, i) => ({
      name: r.name,
      count: distributionCounts[i],
      percent: distributionPercents[i],
      color: RING_COLORS[i % RING_COLORS.length],
    }))

    // ---- 月度流转量：补齐没有核销的月份，图表始终是 6 根柱 ----
    const countByMonth = new Map(monthlyRows.map((r) => [r.ym, toNum(r.count)]))
    const monthlyFlow = Array.from({ length: FLOW_MONTHS }, (_, i) => {
      const d = new Date(flowStart.getFullYear(), flowStart.getMonth() + i, 1)
      return { month: `${d.getMonth() + 1}月`, count: countByMonth.get(monthKey(d)) ?? 0 }
    })

    // ---- 漏斗：以「提交登记」为 100% 基准，各段按批次数递减 ----
    const funnelRow = funnelRows[0]
    const submitted = toNum(funnelRow?.submitted)
    const funnel = [
      { key: 'submitted', label: '提交登记', value: submitted },
      { key: 'approved', label: '审核通过', value: toNum(funnelRow?.approved) },
      { key: 'shelved', label: '收货上架', value: toNum(funnelRow?.shelved) },
      { key: 'reserved', label: '产生预约', value: toNum(funnelRow?.reserved) },
      { key: 'collected', label: '完成核销', value: toNum(funnelRow?.collected) },
    ].map((stage) => ({
      ...stage,
      percent: submitted > 0 ? Math.round((stage.value / submitted) * 100) : 0,
    }))

    // ---- KPI 与环比 ----
    const quarterCollected = toNum(quarterCollectedAgg._sum.qty)
    const prevQuarterCollected = toNum(prevCollectedAgg._sum.qty)
    const flowRow = flowRows[0]
    const onShelfDelta = toNum(flowRow?.received) - toNum(flowRow?.offline) - toNum(flowRow?.closed)

    const avgShelfDays = round1(toNum(avgRow[0]?.avgDays))
    const prevAvgShelfDays =
      prevAvgRow.length && prevAvgRow[0]?.avgDays !== null
        ? round1(toNum(prevAvgRow[0].avgDays))
        : null

    const carbonTotal = round1(toNum(carbonRow[0]?.kg))
    const quarterCarbon = toNum(quarterCarbonRow[0]?.kg)
    const prevQuarterCarbon = toNum(prevCarbonRow[0]?.kg)

    res.json(
      ok({
        range,
        rangeLabel: quarterLabel(qStart),
        prevRangeLabel: quarterLabel(prevQStart),
        generatedAt: now.toISOString(),
        kpi: {
          onShelfBatches: onShelfCount,
          onShelfBatchesDelta: onShelfDelta,
          quarterCollected,
          quarterCollectedDeltaPct: pctChange(quarterCollected, prevQuarterCollected),
          avgShelfDays,
          avgShelfDaysDelta:
            prevAvgShelfDays === null ? null : round1(avgShelfDays - prevAvgShelfDays),
        },
        categoryDistribution,
        // 环图圆心「N 件已核销」直接取服务端合计，前端不再求和
        collectedTotal: distributionCounts.reduce((sum, c) => sum + c, 0),
        monthlyFlow,
        staleItems: staleRows.map((r) => ({
          id: Number(r.id),
          title: r.title,
          categoryName: r.categoryName,
          available: toNum(r.available),
          days: toNum(r.days),
        })),
        carbonTotal,
        carbonDeltaPct: pctChange(quarterCarbon, prevQuarterCarbon),
        // 弹窗里的系数表：可追溯到具体品类（附录 10）
        carbonFactors: categories.map((c) => ({
          name: c.name,
          weightPerUnitKg: c.weightPerUnitKg,
          co2FactorPerKg: c.co2FactorPerKg,
          unitCo2Kg: round1(c.weightPerUnitKg * c.co2FactorPerKg),
        })),
        funnel,
      }),
    )
  } catch (e) {
    next(e)
  }
})

export default router
