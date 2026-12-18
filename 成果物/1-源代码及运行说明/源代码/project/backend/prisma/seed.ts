// 钱塘流物 · 校园旧物捐赠平台 —— 全业务演示种子数据
// 幂等：字典与学生/管理员用 upsert；Item 已存在时整体跳过，重复执行不会翻倍。
// 运行：npm run db:seed

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000
const MINUTE = 60 * 1000
const now = Date.now()
const at = (days: number, hours = 0) => new Date(now + days * DAY + hours * HOUR)

/** 生成近 N 个月内的历史时间，同时保证不越过当前时刻（避免未来时间戳） */
function monthsAgo(monthsBack: number, dayOfMonth: number, hour = 14): Date {
  const ref = new Date(now)
  const monthStart = new Date(ref.getFullYear(), ref.getMonth() - monthsBack, 1, 0, 0, 0, 0)
  const candidate = new Date(ref.getFullYear(), ref.getMonth() - monthsBack, dayOfMonth, hour, 15, 0, 0)
  if (candidate.getTime() <= now - 2 * HOUR) return candidate
  const span = Math.max(2 * HOUR, now - 2 * HOUR - monthStart.getTime())
  return new Date(monthStart.getTime() + Math.floor(span * 0.6))
}

/** 生成今日已完成核销时间：严格落在 [今日 00:00, now - 1 分钟]，确保任何时段演示都命中「今日核销」 */
function todaySlot(index: number): Date {
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  const elapsed = Math.max(15 * MINUTE, now - startOfToday.getTime())
  const offset = Math.floor((elapsed * (index + 1)) / 5)
  const ts = Math.min(now - MINUTE, Math.max(startOfToday.getTime() + MINUTE, startOfToday.getTime() + offset))
  return new Date(ts)
}

/** 固定种子，保证每次生成的数量与成色一致 */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rnd = mulberry32(20261218)
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1))
const pick = <T>(list: T[]): T => list[Math.floor(rnd() * list.length)]

/** 领取码字符集：去掉 O/0/I/1 */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const usedCodes = new Set<string>([
  'QT8822AA',
  'QT8833BB',
  'QT8844CC',
  'QT7755DD',
  'QT6622EE',
  'QT5533FF',
])
function makeCode(): string {
  for (let i = 0; i < 32; i++) {
    const code = Array.from({ length: 8 }, () => CODE_CHARS[Math.floor(rnd() * CODE_CHARS.length)]).join('')
    if (!usedCodes.has(code)) {
      usedCodes.add(code)
      return code
    }
  }
  throw new Error('生成唯一领取码失败')
}

const categories = [
  {
    slug: 'books',
    name: '教材书籍',
    icon: 'book',
    weightPerUnitKg: 1.5,
    co2FactorPerKg: 1.2,
    sortOrder: 1,
  },
  {
    slug: 'clothes',
    name: '衣物鞋帽',
    icon: 'shirt',
    weightPerUnitKg: 0.5,
    co2FactorPerKg: 10,
    sortOrder: 2,
  },
  {
    slug: 'daily',
    name: '生活用品',
    icon: 'cup',
    weightPerUnitKg: 0.8,
    co2FactorPerKg: 3,
    sortOrder: 3,
  },
  {
    slug: 'appliance',
    name: '小家电与数码',
    icon: 'plug',
    weightPerUnitKg: 1.2,
    co2FactorPerKg: 25,
    sortOrder: 4,
  },
  {
    slug: 'stationery',
    name: '文具杂物',
    icon: 'pen',
    weightPerUnitKg: 0.2,
    co2FactorPerKg: 4,
    sortOrder: 5,
  },
  {
    slug: 'sports',
    name: '体育器材',
    icon: 'ball',
    weightPerUnitKg: 1.0,
    co2FactorPerKg: 6,
    sortOrder: 6,
  },
]

const stations = [
  {
    name: '钱江湾生活区驿站',
    address: '钱江湾生活区流水苑西侧，快递点旁',
    openHours: '周一至周五 10:00-18:00',
    contactPhone: '0571-88880001',
  },
  {
    name: '金沙港生活区驿站',
    address: '金沙港生活区清风苑一层东侧',
    openHours: '每日 09:00-21:00',
    contactPhone: '0571-88880002',
  },
]

const admins = [
  { studentNo: 'admin', name: '系统管理员', phone: '0571-88880000', lastLoginOffsetHours: -1 },
  { studentNo: 'admin02', name: '钱江湾驿站管理员', phone: '0571-88880001', lastLoginOffsetHours: -3 },
  { studentNo: 'admin03', name: '金沙港驿站管理员', phone: '0571-88880002', lastLoginOffsetHours: -28 },
]

const activeStudents = [
  { studentNo: '2022010101', name: '陈嘉禾', building: '钱江湾流水苑 3幢', phone: '13857101001', createdDays: -95, loginHours: -2 },
  { studentNo: '2022010102', name: '林书瑶', building: '钱江湾流水苑 5幢', phone: '13857101002', createdDays: -92, loginHours: -4 },
  { studentNo: '2022010103', name: '周予安', building: '金沙港清风苑 2幢', phone: '13857101003', createdDays: -90, loginHours: -26 },
  { studentNo: '2022010104', name: '苏晓棠', building: '钱江湾流水苑 2幢', phone: '13857101004', createdDays: -88, loginHours: -29 },
  { studentNo: '2022010105', name: '何一鸣', building: '金沙港清风苑 4幢', phone: '13857101005', createdDays: -85, loginHours: -49 },
  { studentNo: '2022010106', name: '郑星野', building: '金沙港清风苑 1幢', phone: '13857101006', createdDays: -80, loginHours: -54 },
  { studentNo: '2022010107', name: '梁清越', building: '钱江湾流水苑 6幢', phone: '13857101007', createdDays: -76, loginHours: -72 },
  { studentNo: '2022010108', name: '许知遥', building: '金沙港清风苑 3幢', phone: '13857101008', createdDays: -70, loginHours: -96 },
  { studentNo: '2022010109', name: '唐未晞', building: '钱江湾流水苑 1幢', phone: '13857101009', createdDays: -65, loginHours: -120 },
  { studentNo: '2023010203', name: '顾明远', building: '金沙港清风苑 5幢', phone: '13857102003', createdDays: -58, loginHours: -20 },
  { studentNo: '2023010204', name: '陆思澄', building: '钱江湾流水苑 4幢', phone: '13857102004', createdDays: -52, loginHours: -60 },
  { studentNo: '2023010205', name: '江怀瑾', building: '金沙港清风苑 6幢', phone: '13857102005', createdDays: -45, loginHours: -40 },
  { studentNo: '2023010206', name: '温知夏', building: '钱江湾流水苑 3幢', phone: '13857102006', createdDays: -38, loginHours: -140 },
  { studentNo: '2023010207', name: '谢安澜', building: '金沙港清风苑 2幢', phone: '13857102007', createdDays: -30, loginHours: -85 },
]

/** 第 15 个学生严格保持零历史记录，用于演示新用户空态与首单流程 */
const emptyStudent = {
  studentNo: '2023010202',
  name: '沈叙白',
  building: '钱江湾流水苑 6幢',
  phone: '13857102002',
  createdDays: -10,
}

const titles: Record<string, string[]> = {
  books: [
    '高等数学 第七版 上册',
    '线性代数 第六版',
    '大学物理 上册',
    '数据结构（C 语言版）',
    '计算机网络 自顶向下方法',
    '操作系统概念 第九版',
    '大学英语四级真题精讲',
    '概率论与数理统计',
    '离散数学导论',
    '数字电路基础',
    '西方经济学 微观部分',
    '现代汉语词典 第 7 版',
    '会计学原理教材',
    '马克思主义基本原理',
  ],
  clothes: [
    '优衣库摇粒绒外套',
    '藏青色连帽卫衣',
    '牛仔直筒裤',
    '加厚羽绒服',
    '帆布鞋 41 码',
    '羊毛围巾',
    '针织开衫',
    '运动速干短袖 T 恤',
    '三合一冲锋衣',
    '纯棉睡衣套装',
  ],
  daily: [
    '护眼学习台灯',
    '不锈钢电热水壶',
    '防滑折叠衣架 十只装',
    '床底滚轮收纳箱 60L',
    '陶瓷马克杯（带杯盖）',
    '黑胶防晒晴雨伞',
    '纯棉床上四件套',
    '留香洗衣液 未开封',
    '分层不锈钢保温饭盒',
    '免打孔宿舍置物架',
  ],
  appliance: [
    '罗技无线静音鼠标',
    '机械键盘 87 键 红轴',
    '便携蓝牙小音箱',
    '小米充电宝 10000mAh',
    '负离子速干吹风机',
    '静音桌面小风扇',
    'USB-C 五合一扩展坞',
    '精准电子体重秤',
    '卡西欧函数计算器',
    '桌面迷你加湿器',
  ],
  stationery: [
    '晨光黑色中性笔 一盒',
    '康奈尔错题笔记本',
    '工程绘图直尺圆规套装',
    'A4 复印纸 500 张',
    '风琴多层文件收纳袋',
    '莫兰迪双头荧光笔 六色',
    '省力装订机（含订书钉）',
    '加厚素描本 A4',
    '分类索引便利贴套装',
    '多层桌面文件架',
  ],
  sports: [
    '铝合金羽毛球拍 对装',
    '加厚防滑瑜伽垫 8mm',
    '轴承计数跳绳',
    '标准 PU 7 号篮球',
    '包胶哑铃 5kg 一对',
    '双面反胶乒乓球拍',
    '透气压缩运动护膝',
    '刻度运动水壶 1L',
    '五档乳胶弹力带套装',
    '高清防雾泳镜（含盒）',
  ],
}

const descSuffix: Record<string, string> = {
  books: '书页完整无缺页，少量铅笔重点笔记，翻阅手感良好，可校内自取。',
  clothes: '已清洗消毒并晾晒干燥，无破损无污渍，尺寸合适即可预约领取。',
  daily: '日常爱惜使用，功能完好、外观整洁，配件齐全，整理寝室后转赠给需要的同学。',
  appliance: '通电测试功能正常，按键灵敏、配件齐全，已清洁整理好可放心使用。',
  stationery: '全新或仅拆封试写，数量如描述所示，欢迎打包领走继续发挥价值。',
  sports: '上场次数不多，握把/球面完好无开裂，可到驿站现场查验后再领走。',
}

const conditions = ['NEW', 'GOOD', 'USABLE'] as const
const rejectReasons = [
  '照片反光不清晰，请重新拍摄实物正面与细节图',
  '物品描述偏简略，请补充购买年份与实际使用情况',
  '附件数量说明不够明确，请核对件数后重新提交',
]

async function main() {
  const adminHash = await bcrypt.hash('admin123', 10)
  const studentHash = await bcrypt.hash('123456', 10)

  // 1. 字典：品类
  const categoryIdBySlug = new Map<string, number>()
  for (const c of categories) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {
        name: c.name,
        icon: c.icon,
        weightPerUnitKg: c.weightPerUnitKg,
        co2FactorPerKg: c.co2FactorPerKg,
        sortOrder: c.sortOrder,
      },
      create: c,
    })
    categoryIdBySlug.set(c.slug, row.id)
  }

  // 2. 字典：驿站（同步地址与营业时间，避免旧名残余）
  const stationIds: number[] = []
  for (const s of stations) {
    const found = await prisma.station.findFirst({ where: { name: s.name } })
    const row = found
      ? await prisma.station.update({ where: { id: found.id }, data: s })
      : await prisma.station.create({ data: s })
    stationIds.push(row.id)
  }

  // 3. 用户：3 名管理员 + 14 名活跃学生 + 1 名空态学生
  const adminIds: number[] = []
  for (const a of admins) {
    const row = await prisma.user.upsert({
      where: { studentNo: a.studentNo },
      update: {
        name: a.name,
        role: 'ADMIN',
        phone: a.phone,
        passwordHash: adminHash,
        lastLoginAt: at(0, a.lastLoginOffsetHours),
      },
      create: {
        studentNo: a.studentNo,
        name: a.name,
        role: 'ADMIN',
        phone: a.phone,
        passwordHash: adminHash,
        createdAt: at(-100),
        lastLoginAt: at(0, a.lastLoginOffsetHours),
      },
    })
    adminIds.push(row.id)
  }

  const studentIdByNo = new Map<string, number>()
  const studentIds: number[] = []
  for (const s of activeStudents) {
    const row = await prisma.user.upsert({
      where: { studentNo: s.studentNo },
      update: {
        name: s.name,
        role: 'STUDENT',
        building: s.building,
        phone: s.phone,
        passwordHash: studentHash,
        lastLoginAt: at(0, s.loginHours),
      },
      create: {
        studentNo: s.studentNo,
        name: s.name,
        role: 'STUDENT',
        building: s.building,
        phone: s.phone,
        passwordHash: studentHash,
        createdAt: at(s.createdDays),
        lastLoginAt: at(0, s.loginHours),
      },
    })
    studentIdByNo.set(s.studentNo, row.id)
    studentIds.push(row.id)
  }

  await prisma.user.upsert({
    where: { studentNo: emptyStudent.studentNo },
    update: {
      name: emptyStudent.name,
      role: 'STUDENT',
      building: emptyStudent.building,
      phone: emptyStudent.phone,
      passwordHash: studentHash,
    },
    create: {
      studentNo: emptyStudent.studentNo,
      name: emptyStudent.name,
      role: 'STUDENT',
      building: emptyStudent.building,
      phone: emptyStudent.phone,
      passwordHash: studentHash,
      createdAt: at(emptyStudent.createdDays),
      lastLoginAt: null,
    },
  })

  // 4. 系统配置
  const configs = [
    { key: 'reservation.ttlDays', value: '3', description: '预约有效期（天）' },
    { key: 'reservation.maxPending', value: '2', description: '单个学生同时未领取上限' },
  ]
  for (const c of configs) {
    await prisma.systemConfig.upsert({
      where: { key: c.key },
      update: { value: c.value, description: c.description },
      create: c,
    })
  }

  // 5. 物品与流水已存在则跳过，保证幂等
  const itemCount = await prisma.item.count()
  if (itemCount > 0) {
    console.log(`已存在 ${itemCount} 个批次，跳过物品与预约生成（字典与账号已对齐）`)
    return
  }

  const admin = adminIds[0]
  const admin02 = adminIds[1] ?? admin
  const currentYear = new Date(now).getFullYear()
  const slugs = categories.map((c) => c.slug)
  let srSeq = 0
  const nextSrCode = () => `SR-${currentYear}-${String(++srSeq).padStart(4, '0')}`

  const stuA = studentIdByNo.get('2022010101')! // 陈嘉禾
  const stuB = studentIdByNo.get('2022010102')! // 林书瑶
  const stuC = studentIdByNo.get('2022010103')! // 周予安
  const stuD = studentIdByNo.get('2022010104')! // 苏晓棠
  const stuE = studentIdByNo.get('2022010105')! // 何一鸣
  const stuF = studentIdByNo.get('2022010106')! // 郑星野
  const stuG = studentIdByNo.get('2022010107')! // 梁清越
  const stuH = studentIdByNo.get('2022010108')! // 许知遥
  const stuI = studentIdByNo.get('2022010109')! // 唐未晞
  const stuJ = studentIdByNo.get('2023010203')! // 顾明远
  const stuK = studentIdByNo.get('2023010204')! // 陆思澄
  const stuL = studentIdByNo.get('2023010205')! // 江怀瑾

  type CreatedBatchSpec = {
    title: string
    description: string
    slug: string
    stationIdx: number
    condition: (typeof conditions)[number]
    totalQty: number
    status: 'PENDING' | 'REJECTED' | 'RECEIVING' | 'ON_SHELF' | 'OFFLINE' | 'CLOSED'
    donorId: number
    submittedAt: Date
    receivedAt?: Date
    shelfAt?: Date
    closedAt?: Date
    rejectReason?: string
    offlineNote?: string
    offlineAt?: Date
    tag?: string
  }

  /** 统一建批次并补全前序生命周期日志 */
  async function createBatch(spec: CreatedBatchSpec) {
    const received = ['ON_SHELF', 'OFFLINE', 'CLOSED'].includes(spec.status)
    const item = await prisma.item.create({
      data: {
        title: spec.title,
        description: spec.description,
        categoryId: categoryIdBySlug.get(spec.slug)!,
        stationId: stationIds[spec.stationIdx % stationIds.length],
        condition: spec.condition,
        totalQty: spec.totalQty,
        status: spec.status,
        donorId: spec.donorId,
        submittedAt: spec.submittedAt,
        rejectReason: spec.status === 'REJECTED' ? (spec.rejectReason ?? rejectReasons[0]) : null,
        receivedAt: received ? (spec.receivedAt ?? spec.submittedAt) : null,
        shelfAt: received ? (spec.shelfAt ?? spec.receivedAt ?? spec.submittedAt) : null,
        closedAt: spec.status === 'CLOSED' ? (spec.closedAt ?? spec.shelfAt ?? at(-1)) : null,
        code: received ? nextSrCode() : null,
      },
    })

    const logs: {
      action: string
      fromStatus: string | null
      toStatus: string
      createdAt: Date
      operatorId: number
      qty: number | null
      note: string | null
    }[] = [
      {
        action: 'SUBMIT',
        fromStatus: null,
        toStatus: 'PENDING',
        createdAt: spec.submittedAt,
        operatorId: spec.donorId,
        qty: spec.totalQty,
        note: null,
      },
    ]

    if (spec.status === 'REJECTED') {
      logs.push({
        action: 'REJECT',
        fromStatus: 'PENDING',
        toStatus: 'REJECTED',
        createdAt: new Date(spec.submittedAt.getTime() + 10 * HOUR),
        operatorId: admin,
        qty: null,
        note: item.rejectReason,
      })
    }

    if (['RECEIVING', 'ON_SHELF', 'OFFLINE', 'CLOSED'].includes(spec.status)) {
      logs.push({
        action: 'APPROVE',
        fromStatus: 'PENDING',
        toStatus: 'RECEIVING',
        createdAt: new Date(spec.submittedAt.getTime() + 8 * HOUR),
        operatorId: admin,
        qty: null,
        note: null,
      })
    }

    if (received) {
      logs.push({
        action: 'RECEIVE',
        fromStatus: 'RECEIVING',
        toStatus: 'ON_SHELF',
        createdAt: spec.receivedAt ?? new Date(spec.submittedAt.getTime() + DAY),
        operatorId: admin02,
        qty: spec.totalQty,
        note: null,
      })
    }

    if (spec.status === 'OFFLINE') {
      logs.push({
        action: 'OFFLINE',
        fromStatus: 'ON_SHELF',
        toStatus: 'OFFLINE',
        createdAt: spec.offlineAt ?? new Date((spec.shelfAt ?? spec.submittedAt).getTime() + 12 * DAY),
        operatorId: admin,
        qty: null,
        note: spec.offlineNote ?? '久置无人领取，驿站统一下架整理',
      })
    }

    for (const l of logs) {
      await prisma.itemLog.create({
        data: {
          itemId: item.id,
          scope: 'BATCH',
          action: l.action,
          qty: l.qty,
          fromStatus: l.fromStatus,
          toStatus: l.toStatus,
          operatorId: l.operatorId,
          note: l.note,
          createdAt: l.createdAt,
        },
      })
    }

    return { item, tag: spec.tag }
  }

  /** 创建一条预约并写 RESERVE 日志 */
  async function createReservation(opts: {
    code?: string
    itemId: number
    userId: number
    status: 'PENDING' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED'
    qty: number
    createdAt: Date
    expireAt: Date
    collectedAt?: Date
    cancelledAt?: Date
    cancelReason?: string
  }) {
    const r = await prisma.reservation.create({
      data: {
        code: opts.code ?? makeCode(),
        itemId: opts.itemId,
        userId: opts.userId,
        qty: opts.qty,
        status: opts.status,
        createdAt: opts.createdAt,
        expireAt: opts.expireAt,
        collectedAt: opts.collectedAt ?? null,
        collectedBy: opts.collectedAt ? admin : null,
        cancelledAt: opts.cancelledAt ?? null,
        cancelReason: opts.cancelReason ?? null,
      },
    })
    await prisma.itemLog.create({
      data: {
        itemId: opts.itemId,
        reservationId: r.id,
        scope: 'RESERVATION',
        action: 'RESERVE',
        qty: opts.qty,
        fromStatus: 'ON_SHELF',
        toStatus: 'ON_SHELF',
        operatorId: opts.userId,
        createdAt: opts.createdAt,
      },
    })
    return r
  }

  // ============================================================
  // A. 待审核（8 件）：含陈嘉禾的演示件 + 覆盖 6 品类，供管理员审核台演示
  // ============================================================
  const pendingSpecs: CreatedBatchSpec[] = [
    {
      title: '高数考研辅导全书（含手写重点）',
      description: '去年整理的高数重点笔记与经典题型汇编，附历年真题册，字迹工整清晰。',
      slug: 'books',
      stationIdx: 0,
      condition: 'NEW',
      totalQty: 2,
      status: 'PENDING',
      donorId: stuA,
      submittedAt: at(-1, -4),
    },
    ...Array.from({ length: 7 }, (_, i) => {
      const slug = slugs[(i + 1) % slugs.length]
      return {
        title: `${titles[slug][i % titles[slug].length]}（新提交）`,
        description: `${descSuffix[slug]}本学期整理闲置出清，欢迎有需要的同学领取。`,
        slug,
        stationIdx: i % 2,
        condition: conditions[i % 3],
        totalQty: int(1, 3),
        status: 'PENDING' as const,
        donorId: studentIds[(i + 1) % studentIds.length],
        submittedAt: at(-2, -(i * 2)),
      }
    }),
  ]
  for (const s of pendingSpecs) await createBatch(s)

  // ============================================================
  // B. 已驳回（5 件）：含陈嘉禾 1 件明确驳回原因的批次，供演示「编辑重提」
  // ============================================================
  const rejectedSpecs: CreatedBatchSpec[] = [
    {
      title: '九成新桌面小音响',
      description: '电脑旁用的小音箱，USB 供电，平时较少开大音量，现整理送出。',
      slug: 'appliance',
      stationIdx: 1,
      condition: 'GOOD',
      totalQty: 1,
      status: 'REJECTED',
      donorId: stuA,
      submittedAt: at(-4, -2),
      rejectReason: '图片不清晰，请补充通电指示灯及背面接口照片后重新提交',
    },
    ...Array.from({ length: 4 }, (_, i) => {
      const slug = slugs[(i + 2) % slugs.length]
      return {
        title: `${titles[slug][(i + 2) % titles[slug].length]}`,
        description: `${descSuffix[slug]}宿舍日常整理捐出，请按需挑选。`,
        slug,
        stationIdx: (i + 1) % 2,
        condition: conditions[(i + 1) % 3],
        totalQty: int(1, 2),
        status: 'REJECTED' as const,
        donorId: studentIds[(i + 2) % studentIds.length],
        submittedAt: at(-6 - i),
        rejectReason: rejectReasons[i % rejectReasons.length],
      }
    }),
  ]
  for (const s of rejectedSpecs) await createBatch(s)

  // ============================================================
  // C. 待收货（6 件）：含陈嘉禾 1 件「2 件」物品，供管理员演示收货入库与实收修正留痕
  // ============================================================
  const receivingSpecs: CreatedBatchSpec[] = [
    {
      title: '折叠露营椅（配收纳袋）',
      description: '秋游用过一次的加粗铝合金折叠椅，收纳便携，带侧边杯架。',
      slug: 'sports',
      stationIdx: 0,
      condition: 'NEW',
      totalQty: 2,
      status: 'RECEIVING',
      donorId: stuA,
      submittedAt: at(-3, -5),
    },
    ...Array.from({ length: 5 }, (_, i) => {
      const slug = slugs[i % slugs.length]
      return {
        title: `${titles[slug][(i + 3) % titles[slug].length]}`,
        description: `${descSuffix[slug]}已通过初审，本周内送达对应生活区驿站。`,
        slug,
        stationIdx: i % 2,
        condition: conditions[i % 3],
        totalQty: int(2, 4),
        status: 'RECEIVING' as const,
        donorId: studentIds[(i + 3) % studentIds.length],
        submittedAt: at(-4 - i),
      }
    }),
  ]
  for (const s of receivingSpecs) await createBatch(s)

  // ============================================================
  // D. 已下架（5 件）
  // ============================================================
  for (let i = 0; i < 5; i++) {
    const slug = slugs[(i + 3) % slugs.length]
    await createBatch({
      title: `${titles[slug][(i + 4) % titles[slug].length]}`,
      description: `${descSuffix[slug]}此前长期陈列在驿站货架，现已收回整理。`,
      slug,
      stationIdx: i % 2,
      condition: conditions[i % 3],
      totalQty: int(1, 2),
      status: 'OFFLINE',
      donorId: studentIds[(i + 4) % studentIds.length],
      submittedAt: monthsAgo(1, 4 + i * 3),
      receivedAt: monthsAgo(1, 5 + i * 3),
      shelfAt: monthsAgo(1, 6 + i * 3),
      offlineAt: at(-8 - i),
    })
  }

  // ============================================================
  // E. 已完结（18 件）：横跨近 6 个月 & 全部 6 个品类，让统计看板折线与环图丰满真实
  //    前 12 件按近 6 个月分布（第 5~0 月各有 2 件），再加 6 件补充上季与本季；
  //    其中第 1 件为陈嘉禾捐赠，确保其「我捐的」5 类状态全覆盖。
  // ============================================================
  const closedMonthPlan = [5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 1, 0, 0, 0, 0]
  const closedBatches: { itemId: number; title: string; donorId: number; totalQty: number; slug: string }[] = []

  for (let i = 0; i < closedMonthPlan.length; i++) {
    const mBack = closedMonthPlan[i]
    const slug = slugs[i % slugs.length]
    const totalQty = i === 0 ? 2 : int(1, 2)
    const dayBase = Math.min(26, 3 + (i % 6) * 4)
    const collectedAt = monthsAgo(mBack, dayBase, 14 + (i % 4))
    const shelfAt = new Date(collectedAt.getTime() - 4 * DAY)
    const receivedAt = new Date(shelfAt.getTime() - 12 * HOUR)
    const submittedAt = new Date(receivedAt.getTime() - 2 * DAY)

    const { item } = await createBatch({
      title: i === 0 ? '全套四六级词汇闪卡（400张）' : titles[slug][(i + 1) % titles[slug].length],
      description: `${descSuffix[slug]}校园日常流转好物，已全部核销领走。`,
      slug: i === 0 ? 'books' : slug,
      stationIdx: i % 2,
      condition: i === 0 ? 'NEW' : conditions[i % 3],
      totalQty,
      status: 'CLOSED',
      donorId: i === 0 ? stuA : studentIds[(i + 2) % studentIds.length],
      submittedAt,
      receivedAt,
      shelfAt,
      closedAt: collectedAt,
    })

    // 完结单由其他同学领走，其中第 3 件由陈嘉禾作为领取人完成核销（丰富「我的记录」）
    const receiverId = i === 2 ? stuA : studentIds[(i + 5) % studentIds.length]
    const reservedAt = new Date(collectedAt.getTime() - DAY)
    const r = await createReservation({
      itemId: item.id,
      userId: receiverId,
      status: 'COLLECTED',
      qty: totalQty,
      createdAt: reservedAt,
      expireAt: new Date(reservedAt.getTime() + 3 * DAY),
      collectedAt,
    })
    await prisma.item.update({
      where: { id: item.id },
      data: { collectedQty: totalQty },
    })
    await prisma.itemLog.create({
      data: {
        itemId: item.id,
        reservationId: r.id,
        scope: 'RESERVATION',
        action: 'COLLECT',
        qty: totalQty,
        fromStatus: 'PENDING',
        toStatus: 'COLLECTED',
        operatorId: admin,
        createdAt: collectedAt,
      },
    })
    await prisma.itemLog.create({
      data: {
        itemId: item.id,
        scope: 'BATCH',
        action: 'CLOSE',
        qty: totalQty,
        fromStatus: 'ON_SHELF',
        toStatus: 'CLOSED',
        operatorId: admin,
        createdAt: collectedAt,
      },
    })
    closedBatches.push({ itemId: item.id, title: item.title, donorId: item.donorId, totalQty, slug })
  }

  // ============================================================
  // F. 在架物品（72 件 = 6 页完整无限滚动）
  // ============================================================

  // F1. 6 个核心联动演示单（全部在近期上架，排序靠前便于一眼定位）
  const demoSony = await createBatch({
    title: '索尼降噪耳机（含收纳盒）',
    description: '降噪与蓝牙连接一切正常，耳罩干净无破损，附原装硬壳收纳盒与充电线。',
    slug: 'appliance',
    stationIdx: 0,
    condition: 'NEW',
    totalQty: 1,
    status: 'ON_SHELF',
    donorId: stuH,
    submittedAt: at(-5),
    receivedAt: at(-4),
    shelfAt: at(-3),
  })
  await createReservation({
    code: 'QT8822AA',
    itemId: demoSony.item.id,
    userId: stuB, // 林书瑶全额锁单
    status: 'PENDING',
    qty: 1,
    createdAt: at(-1, 2),
    expireAt: at(2, 6),
  })
  await prisma.item.update({ where: { id: demoSony.item.id }, data: { reservedQty: 1 } })

  const demoKindle = await createBatch({
    title: 'Kindle Paperwhite 电子书阅读器',
    description: '6 英寸墨水屏护眼清晰，带磁吸保护壳，适合通勤和图书馆阅读专业资料。',
    slug: 'appliance',
    stationIdx: 1,
    condition: 'GOOD',
    totalQty: 1,
    status: 'ON_SHELF',
    donorId: stuI,
    submittedAt: at(-5, -2),
    receivedAt: at(-4, -1),
    shelfAt: at(-3, -2),
  })
  await createReservation({
    code: 'QT8833BB',
    itemId: demoKindle.item.id,
    userId: stuB, // 林书瑶全额锁单（第 2 个占满其额度）
    status: 'PENDING',
    qty: 1,
    createdAt: at(-1, 3),
    expireAt: at(2, 8),
  })
  await prisma.item.update({ where: { id: demoKindle.item.id }, data: { reservedQty: 1 } })

  const demoKaoyan = await createBatch({
    title: '考研英语一真题解析套装',
    description: '近十年考研英语一全套真题与手译本，无大面积涂画，共 3 套分册可单约。',
    slug: 'books',
    stationIdx: 0,
    condition: 'GOOD',
    totalQty: 3,
    status: 'ON_SHELF',
    donorId: stuG,
    submittedAt: at(-6),
    receivedAt: at(-5),
    shelfAt: at(-4),
  })
  await createReservation({
    code: 'QT8844CC',
    itemId: demoKaoyan.item.id,
    userId: stuC, // 周予安预约 1 件（仍余 2 件）
    status: 'PENDING',
    qty: 1,
    createdAt: at(-1, 4),
    expireAt: at(2, 4),
  })
  await prisma.item.update({ where: { id: demoKaoyan.item.id }, data: { reservedQty: 1 } })

  const demoLamp = await createBatch({
    title: '小米米家护眼台灯 Pro',
    description: '国 AA 级照度无频闪，支持亮度色温无极旋钮调节，灯臂稳固无松动。',
    slug: 'daily',
    stationIdx: 0,
    condition: 'NEW',
    totalQty: 1,
    status: 'ON_SHELF',
    donorId: stuJ,
    submittedAt: at(-8),
    receivedAt: at(-7),
    shelfAt: at(-6),
  })
  await createReservation({
    code: 'QT7755DD',
    itemId: demoLamp.item.id,
    userId: stuF, // 郑星野已超时的 PENDING 预约 -> 核销或查详情触发惰性回收并通知陈嘉禾
    status: 'PENDING',
    qty: 1,
    createdAt: at(-5),
    expireAt: at(-2),
  })
  await prisma.item.update({ where: { id: demoLamp.item.id }, data: { reservedQty: 1 } })

  const demoMuji = await createBatch({
    title: '无印良品亚克力桌面收纳盒',
    description: '三层透明抽屉盒，放文具、耳机和护肤品都很顺手，已擦拭干净。',
    slug: 'stationery',
    stationIdx: 1,
    condition: 'NEW',
    totalQty: 2,
    status: 'ON_SHELF',
    donorId: stuE,
    submittedAt: at(-7),
    receivedAt: at(-6),
    shelfAt: at(-5),
  })
  await createReservation({
    itemId: demoMuji.item.id,
    userId: stuA, // 陈嘉禾唯一的有效 PENDING（24 小时内即将到期）
    status: 'PENDING',
    qty: 1,
    createdAt: at(-2, 10),
    expireAt: at(0, 14),
  })
  await prisma.item.update({ where: { id: demoMuji.item.id }, data: { reservedQty: 1 } })

  const demoMouse = await createBatch({
    title: '罗技 G304 无线游戏鼠标',
    description: '轻量化无线连接稳定无延迟，滚轮微动回弹清脆，附带全新备用五号电池。',
    slug: 'appliance',
    stationIdx: 0,
    condition: 'GOOD',
    totalQty: 2,
    status: 'ON_SHELF',
    donorId: stuK,
    submittedAt: at(-7, -3),
    receivedAt: at(-6, -2),
    shelfAt: at(-4, -3),
  })
  const todayCollectTs0 = todaySlot(0)
  const rToday0 = await createReservation({
    code: 'QT6622EE',
    itemId: demoMouse.item.id,
    userId: stuL, // 江怀瑾今日已核销 -> 测试重复核销拦截 + 今日核销榜
    status: 'COLLECTED',
    qty: 1,
    createdAt: at(-1, -4),
    expireAt: at(2),
    collectedAt: todayCollectTs0,
  })
  await prisma.item.update({ where: { id: demoMouse.item.id }, data: { collectedQty: 1 } })
  await prisma.itemLog.create({
    data: {
      itemId: demoMouse.item.id,
      reservationId: rToday0.id,
      scope: 'RESERVATION',
      action: 'COLLECT',
      qty: 1,
      fromStatus: 'PENDING',
      toStatus: 'COLLECTED',
      operatorId: admin,
      createdAt: todayCollectTs0,
    },
  })

  // F2. 再补 2 件全额锁单明星在架品（合计 5 件 available === 0），便于关闭「仅看有货」后展示锁单与收藏
  const demoPolaroid = await createBatch({
    title: '富士拍立得 Mini11 冰晶白',
    description: '自动曝光成片稳定，带腕绳与透明保护壳，测试闪光灯正常。',
    slug: 'appliance',
    stationIdx: 1,
    condition: 'NEW',
    totalQty: 1,
    status: 'ON_SHELF',
    donorId: stuG,
    submittedAt: at(-9),
    receivedAt: at(-8),
    shelfAt: at(-7),
  })
  await createReservation({
    itemId: demoPolaroid.item.id,
    userId: stuC, // 周予安第 2 条 PENDING
    status: 'PENDING',
    qty: 1,
    createdAt: at(-1, -1),
    expireAt: at(1, 20),
  })
  await prisma.item.update({ where: { id: demoPolaroid.item.id }, data: { reservedQty: 1 } })

  const demoFan = await createBatch({
    title: '德施曼静音可夹持桌面风扇',
    description: '四档风力 Type-C 充电款，底座可立可夹宿舍床头，续航给力。',
    slug: 'appliance',
    stationIdx: 0,
    condition: 'GOOD',
    totalQty: 1,
    status: 'ON_SHELF',
    donorId: stuH,
    submittedAt: at(-10),
    receivedAt: at(-9),
    shelfAt: at(-8),
  })
  await createReservation({
    itemId: demoFan.item.id,
    userId: stuD, // 苏晓棠第 1 条 PENDING
    status: 'PENDING',
    qty: 1,
    createdAt: at(-1, -3),
    expireAt: at(1, 18),
  })
  await prisma.item.update({ where: { id: demoFan.item.id }, data: { reservedQty: 1 } })

  // F3. 6 件在架超 30 天的滞销预警品（collectedQty=0, reservedQty=0，让看板「滞销预警 Top 5」满 5 条且可下架测试）
  const staleCatalog = [
    { title: '建筑制图一号图板与丁字尺', slug: 'stationery', daysAgo: 62, qty: 2 },
    { title: '加厚保暖冬季棉拖 42 码', slug: 'clothes', daysAgo: 54, qty: 2 },
    { title: 'C++ Primer 中文版 第 5 版', slug: 'books', daysAgo: 48, qty: 3 },
    { title: '宿舍床头悬挂收纳篮 双个装', slug: 'daily', daysAgo: 43, qty: 2 },
    { title: '实心臂力器 40kg 弹簧款', slug: 'sports', daysAgo: 39, qty: 2 },
    { title: '有线 USB 外接小键盘', slug: 'appliance', daysAgo: 35, qty: 3 },
  ]
  for (const [idx, s] of staleCatalog.entries()) {
    await createBatch({
      title: s.title,
      description: `${descSuffix[s.slug]}驿站陈列有一段时间了，成色依然良好，欢迎来驿站领走。`,
      slug: s.slug,
      stationIdx: idx % 2,
      condition: conditions[idx % 3],
      totalQty: s.qty,
      status: 'ON_SHELF',
      donorId: studentIds[(idx + 6) % studentIds.length],
      submittedAt: at(-(s.daysAgo + 4)),
      receivedAt: at(-(s.daysAgo + 2)),
      shelfAt: at(-s.daysAgo),
    })
  }

  // F4. 其余 58 件常规在架批次（总计 6 + 2 + 6 + 58 = 72 件在架，恰好 6 页无限滚动）
  const regularShelfIds: { id: number; slug: string; totalQty: number; shelfAt: Date }[] = []
  for (let i = 0; i < 58; i++) {
    const slug = i === 0 ? 'stationery' : slugs[i % slugs.length]
    const pool = titles[slug]
    const safeShelfDays = i === 0 ? 11 : 10 + (i % 19)
    const shelfAt = at(-safeShelfDays, 4)
    const receivedAt = new Date(shelfAt.getTime() - DAY)
    const submittedAt = new Date(receivedAt.getTime() - 2 * DAY)
    const totalQty = i === 0 ? 3 : int(2, 5)

    const { item } = await createBatch({
      title: i === 0 ? '全新未拆封 A4 打印纸 500 张' : pool[(i + 2) % pool.length],
      description: `${descSuffix[slug]}本批次共 ${totalQty} 件，支持按需预约后前往驿站核销领取。`,
      slug,
      stationIdx: i % 2,
      condition: i === 0 ? 'NEW' : conditions[i % 3],
      totalQty,
      status: 'ON_SHELF',
      donorId: i === 0 ? stuA : studentIds[(i + 3) % studentIds.length],
      submittedAt,
      receivedAt,
      shelfAt,
    })
    regularShelfIds.push({ id: item.id, slug, totalQty, shelfAt })
  }

  // 为常规在架物品挂载丰富历史核销、今日核销、待领取、主动取消与已超时记录
  let cursor = 0

  // 1) 在架批次上补充 2 笔「今日核销」（加上 QT6622EE 合计今日 3 单 4 件），让核销台今日记录丰满
  for (let t = 0; t < 2; t++) {
    const target = regularShelfIds[cursor++]
    const qty = t === 1 ? 2 : 1
    const cAt = todaySlot(t + 1)
    const r = await createReservation({
      itemId: target.id,
      userId: studentIds[(t + 8) % studentIds.length],
      status: 'COLLECTED',
      qty,
      createdAt: at(-2, t),
      expireAt: at(1, t),
      collectedAt: cAt,
    })
    await prisma.item.update({ where: { id: target.id }, data: { collectedQty: qty } })
    await prisma.itemLog.create({
      data: {
        itemId: target.id,
        reservationId: r.id,
        scope: 'RESERVATION',
        action: 'COLLECT',
        qty,
        fromStatus: 'PENDING',
        toStatus: 'COLLECTED',
        operatorId: admin02,
        createdAt: cAt,
      },
    })
  }

  // 2) 在架部分核销流水（16 笔跨近 6 个月，覆盖全品类，与 CLOSED 18 笔共同构成平滑上升趋势）
  const partialMonths = [5, 5, 4, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0, 0, 0]
  for (let i = 0; i < partialMonths.length; i++) {
    const target = regularShelfIds[cursor++]
    const mBack = partialMonths[i]
    const cAt = monthsAgo(mBack, 6 + (i % 15), 11 + (i % 6))
    const r = await createReservation({
      itemId: target.id,
      userId: studentIds[(i + 4) % studentIds.length],
      status: 'COLLECTED',
      qty: 1,
      createdAt: new Date(cAt.getTime() - DAY),
      expireAt: new Date(cAt.getTime() + 2 * DAY),
      collectedAt: cAt,
    })
    await prisma.item.update({ where: { id: target.id }, data: { collectedQty: 1 } })
    await prisma.itemLog.create({
      data: {
        itemId: target.id,
        reservationId: r.id,
        scope: 'RESERVATION',
        action: 'COLLECT',
        qty: 1,
        fromStatus: 'PENDING',
        toStatus: 'COLLECTED',
        operatorId: admin,
        createdAt: cAt,
      },
    })
  }

  // 3) 陈嘉禾的 1 条已取消与 1 条已超时落库记录（让其「我的记录」呈现 PENDING + COLLECTED + CANCELLED + EXPIRED 四态）
  {
    const cancelTarget = regularShelfIds[cursor++]
    const rCancel = await createReservation({
      itemId: cancelTarget.id,
      userId: stuA,
      status: 'CANCELLED',
      qty: 1,
      createdAt: at(-8),
      expireAt: at(-5),
      cancelledAt: at(-7),
      cancelReason: '学生取消',
    })
    await prisma.itemLog.create({
      data: {
        itemId: cancelTarget.id,
        reservationId: rCancel.id,
        scope: 'RESERVATION',
        action: 'CANCEL',
        qty: 1,
        fromStatus: 'PENDING',
        toStatus: 'CANCELLED',
        operatorId: stuA,
        createdAt: at(-7),
      },
    })

    const expireTarget = regularShelfIds[cursor++]
    const rExp = await createReservation({
      itemId: expireTarget.id,
      userId: stuA,
      status: 'EXPIRED',
      qty: 1,
      createdAt: at(-11),
      expireAt: at(-8),
      cancelledAt: at(-8),
      cancelReason: '超时回收',
    })
    await prisma.itemLog.create({
      data: {
        itemId: expireTarget.id,
        reservationId: rExp.id,
        scope: 'RESERVATION',
        action: 'EXPIRE',
        qty: 1,
        fromStatus: 'PENDING',
        toStatus: 'EXPIRED',
        operatorId: stuA,
        note: '超时回收，归还 1 件',
        createdAt: at(-8),
      },
    })
  }

  // 4) 固定演示「已取消拦截」码 QT5533FF + 其他同学的 5 条历史取消
  {
    const cancelDemoTarget = regularShelfIds[cursor++]
    const rDemoCancel = await createReservation({
      code: 'QT5533FF',
      itemId: cancelDemoTarget.id,
      userId: stuG, // 梁清越取消
      status: 'CANCELLED',
      qty: 1,
      createdAt: at(-5),
      expireAt: at(-2),
      cancelledAt: at(-4),
      cancelReason: '学生取消',
    })
    await prisma.itemLog.create({
      data: {
        itemId: cancelDemoTarget.id,
        reservationId: rDemoCancel.id,
        scope: 'RESERVATION',
        action: 'CANCEL',
        qty: 1,
        fromStatus: 'PENDING',
        toStatus: 'CANCELLED',
        operatorId: stuG,
        createdAt: at(-4),
      },
    })
  }
  for (let i = 0; i < 5; i++) {
    const target = regularShelfIds[cursor++]
    const uId = studentIds[(i + 7) % studentIds.length]
    const r = await createReservation({
      itemId: target.id,
      userId: uId,
      status: 'CANCELLED',
      qty: 1,
      createdAt: at(-6 - i),
      expireAt: at(-3 - i),
      cancelledAt: at(-5 - i),
      cancelReason: '学生取消',
    })
    await prisma.itemLog.create({
      data: {
        itemId: target.id,
        reservationId: r.id,
        scope: 'RESERVATION',
        action: 'CANCEL',
        qty: 1,
        fromStatus: 'PENDING',
        toStatus: 'CANCELLED',
        operatorId: uId,
        createdAt: at(-5 - i),
      },
    })
  }

  // 5) 其余同学的待领取预约（严格控制每位学生总有效 PENDING ≤ 2，陈嘉禾保持 1）
  const extraPendingAssignees = [
    { userId: stuD, expireHours: 16 },  // 苏晓棠第 2 条（24h 内到期）
    { userId: stuE, expireHours: 42 },  // 何一鸣第 1 条
    { userId: stuF, expireHours: 36 },  // 郑星野第 2 条（第 1 条是已超时 QT7755DD）
    { userId: stuG, expireHours: 20 },  // 梁清越第 1 条
    { userId: stuH, expireHours: 48 },  // 许知遥第 1 条
    { userId: stuI, expireHours: 52 },  // 唐未晞第 1 条
    { userId: stuJ, expireHours: 14 },  // 顾明远第 1 条（24h 内到期）
    { userId: stuK, expireHours: 44 },  // 陆思澄第 1 条
    { userId: stuL, expireHours: 60 },  // 江怀瑾第 1 条
    { userId: studentIdByNo.get('2023010206')!, expireHours: 50 },
    { userId: studentIdByNo.get('2023010207')!, expireHours: 30 },
  ]
  for (const [idx, p] of extraPendingAssignees.entries()) {
    const target = regularShelfIds[cursor++]
    await createReservation({
      itemId: target.id,
      userId: p.userId,
      status: 'PENDING',
      qty: 1,
      createdAt: at(-1, -idx),
      expireAt: at(0, p.expireHours),
    })
    await prisma.item.update({ where: { id: target.id }, data: { reservedQty: 1 } })
  }

  // ============================================================
  // G. 收藏关注（ItemWatch）与站内通知（Notification）
  // ============================================================
  const watchPairs: [number, number][] = [
    // 主角陈嘉禾（2022010101）关注 3 个核心锁单演示品 + 1 个有余量物品
    [stuA, demoSony.item.id],
    [stuA, demoKindle.item.id],
    [stuA, demoLamp.item.id],
    [stuA, demoMouse.item.id],
    // 其他同学也关注部分演示品，让「关注人数」角标更有说服力
    [stuD, demoSony.item.id],
    [stuF, demoKindle.item.id],
    [stuG, demoPolaroid.item.id],
    [stuH, demoFan.item.id],
    [stuJ, demoKaoyan.item.id],
    [stuK, demoSony.item.id],
  ]
  for (const [userId, itemId] of watchPairs) {
    await prisma.itemWatch.create({ data: { userId, itemId } })
  }

  // 为陈嘉禾预置 3 条典型通知（2 未读 + 1 已读），便于点开即见铃铛红点与历史流转通知
  await prisma.notification.createMany({
    data: [
      {
        userId: stuA,
        itemId: demoMouse.item.id,
        type: 'ITEM_RELEASED',
        title: '关注的物品已释放余量',
        content: `你关注的「${demoMouse.item.title}」有预约被取消，已释放 1 件可预约，快去看看吧！`,
        readAt: null,
        createdAt: at(0, -3),
      },
      {
        userId: stuA,
        itemId: demoKaoyan.item.id,
        type: 'ITEM_RELEASED',
        title: '关注的物品已释放余量',
        content: `你关注的「${demoKaoyan.item.title}」有预约超时未领取，已自动释放 1 件可预约。`,
        readAt: null,
        createdAt: at(-1, 2),
      },
      {
        userId: stuA,
        itemId: closedBatches[1].itemId,
        type: 'ITEM_COLLECTED_OUT',
        title: '关注的物品已被领走',
        content: `你关注的「${closedBatches[1].title}」已被其他同学核销领完，去发现页看看其他闲置吧。`,
        readAt: at(-1),
        createdAt: at(-2),
      },
    ],
  })

  console.log(
    `种子完成：${await prisma.user.count()} 位用户 / ${await prisma.item.count()} 个批次 / ${await prisma.reservation.count()} 条预约 / ${await prisma.itemWatch.count()} 条关注 / ${await prisma.notification.count()} 条通知 / ${await prisma.itemLog.count()} 条日志`,
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
