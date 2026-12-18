# HANDOFF · 钱塘流物（校园旧物捐赠平台）— 项目记忆导出

> 导出时间：2026-12-18 ｜ 依据分支：**`Develop`（487b10d）** ｜ 读者：接手本项目的下一个模型 / 工程师
>
> **先看这一条**：完整三人协作成果在 **`Develop`** 分支（20 个提交领先 main，文档 01–08、全部页面、ESLint 均已合入）。`main` 目前只合入了 A 的 PR #2（只有后端内核 + 后台两页）。接手时先 `git checkout Develop`；若要让 main 完整，再从 Develop 提 PR。

---

## 1. 30 秒速览

| 项 | 内容 |
| --- | --- |
| 项目 | 钱塘流物 · 校园旧物捐赠平台（《Web前端开发技术与UI设计》期末大作业，选题第 5 题） |
| 一句话 | 面向本校毕业季的闲置物品捐赠与领取平台，让每一件物品的流转都有据可查 |
| 用户 | 学生（捐赠 + 领取同一账号）/ 管理员（资助中心、宿管） |
| 闭环 | 提交登记 → 审核 → 送达驿站收货入库 → 浏览预约 → 凭码核销 → 完结 / 继续 → 履历沉淀 |
| 技术栈 | Vue 3.4 + TS(strict) + Vite 5 + Router 4 + Pinia + axios + zod + ECharts（看板）；后台 Element Plus；Node 20 + Express 4 + Prisma 6 + SQLite；JWT + bcryptjs；npm workspaces |
| 端口 | 前端 5173（Vite，/api 与 /uploads 代理到 3001）· 后端 3001 |
| 现状 | 阶段 1–4 完成、F1–F7 全部实现、22 条接口、文档 01–08 与截图齐备；仅剩 P2（CSV 导出、配额、深色、重新上架）未做 |

---

## 2. 三步启动（在仓库根目录）

```bash
# 1. 安装依赖（Node ≥ 20.10，npm ≥ 10，engines 与 .nvmrc 已锁定）
npm ci
# 2. 生成环境变量（.env 被 gitignore，必须手动复制；JWT_SECRET 留空则退回开发密钥）
cp project/backend/.env.example project/backend/.env
# 3. 建表 + 灌种子 + 同时起前后端
npm run db:push && npm run db:seed && npm run dev
```

- 根脚本都带 `node scripts/check-node.mjs` 版本校验（低于 20 会给中文提示并退出）；`scripts/dev.mjs` 用 child_process 同时拉起前后端，不依赖 concurrently。
- Windows cmd 无 `cp`，用 `copy`；PowerShell 5.1 不支持 `&&`，拆成多行。
- 其他根脚本：`db:reset`（重置并重灌种子）、`build` / `start`（生产构建 + 后端单端口 3001 托管 dist）、`lint` / `lint:fix`、`format` / `format:check`、`type-check`（front + backend）、husky + lint-staged + commitlint（`feat|fix|docs|style|refactor|test(scope): 描述`）。

### 演示账号（以当前种子与 README 为准；学生账号密码为 **123456**）

| 角色 | 账号 | 密码 | 说明 |
| --- | --- | --- | --- |
| 系统管理员 | `admin` | `admin123` | 物品管理、核销台、看板 |
| 驿站管理员 | `admin02` | `admin123` | 第二个管理员 |
| 学生 ×9 | `2022010101` ~ `2022010109` | `123456` | 均有捐赠/预约记录 |
| 空态学生 | `2023010202` | `123456` | 无任何记录，演示空状态 |

- 种子：`project/backend/prisma/seed.ts`，固定随机种子、幂等（重复执行不翻倍），80 批次覆盖 6 状态 + 30 条预约（含已超时演示单）+ 6 品类 + 2 驿站 + 9 学生 + 1 空态学生。
- `dev.db`、`.env`、`uploads/*`（除 .gitkeep）、`dist/` 均被 gitignore；换机后靠 `db:push + db:seed` 重建。

---

## 3. 仓库地图（Develop 分支）

```text
campus-donate/
├─ package.json            根 workspace：dev/build/start/db:*/lint/format/type-check
├─ scripts/                check-node.mjs（版本校验）· dev.mjs（并行起前后端）
├─ docs/                   交付文档（权威事实来源）
│   ├─ 01-项目需求说明书.md        用户故事、双轨状态机、F1–F7 验收标准、权限矩阵
│   ├─ 02-数据结构与系统架构说明.md  ER/7 表、22 条接口、设计决策、踩坑、代码地图
│   ├─ 03-三人分工与贡献说明.md     A/B/C 模块所有权、人天、周计划、交付物归属
│   ├─ 04-开发阶段Prompt集.md       阶段 3/4/5 逐条 Prompt + 文件边界 + 通用上下文
│   ├─ 05-响应式适配验收.md / 06-演示视频脚本 / 07-项目总结报告 / 08-答辩PPT大纲与三问
│   ├─ 需求澄清清单.md（Q1–Q12 决议）· screenshots/（实测截图）· 选题检查清单.docx
├─ prototype/              10 个静态 HTML 原型 + assets/proto.css（UI 唯一基准，禁止私增删）
└─ project/
   ├─ front/src/
   │  ├─ api/        http.ts（axios 实例+双拦截器）· admin.ts · items.ts · my.ts
   │  ├─ components/ base/（AsyncState/AppButton/AppTag/BlurUpImage/EmptyState/ErrorState/SkeletonCard）
   │  │              business/（ItemCard/Timeline）· layout/（SiteHeader/AdminSidebar/PageContainer/ErrorBoundary/ToastHost）
   │  ├─ composables/ useRequest · useToast · useDialogFocus
   │  ├─ router/     index.ts（全懒加载 10 路由）· guards.ts（回跳/403）
   │  ├─ stores/     user.ts（token+用户）· dict.ts（品类/驿站缓存）· ui.ts（顶栏文案）
   │  ├─ styles/     tokens.css（用户端设计 token）· base.css
   │  ├─ types/      schemas.ts（zod 唯一实现）· index.ts（转出 + DTO 类型 + 展示映射）
   │  ├─ utils/      image.ts（前端压缩）
   │  └─ views/      login/ discover/ item-detail/ donate/ my-records/
   │                 admin/AdminLayout.vue · admin/items/ItemListView.vue · admin/redeem/RedeemView.vue · admin/dashboard/DashboardView.vue
   │                 error/ForbiddenView.vue · NotFoundView.vue
   └─ backend/src/
      ├─ index.ts   装配：json → /uploads 静态 → /api/auth、/api(items+my+reservations)、/api/admin/stats、/api/admin → /api 404 → dist 托管 → errorHandler
      ├─ lib/       env(自写 .env 加载) · prisma(单例) · jwt · errors(BizError+ERR) · response(ok/fail/httpStatusOf)
      │             constants · schema(zod) · config(SystemConfig 读取) · expire(sweepExpired)
      ├─ middleware/ auth(requireAuth) · role(requireRole) · validate(zod) · errorHandler
      ├─ routes/    auth.ts · items.ts · my.ts · reservations.ts · admin.ts · stats.ts
      ├─ prisma/    schema.prisma（7 模型）· seed.ts · dev.db（gitignore）
      └─ uploads/   运行期图片目录（gitignore 除 .gitkeep）
```

> `docs/02` 文末有「代码地图」，按文件列了职责，接手时优先读它和 `docs/04` 的文件边界表。

---

## 4. 领域模型与业务规则（改代码前必读）

**双轨状态机**

- 批次 `Item.status`：`PENDING` 待审核 → `RECEIVING` 待收货 → `ON_SHELF` 在架 → `CLOSED` 已完结（领完自动）；分支 `REJECTED` 已驳回（可编辑重提回 PENDING）、`OFFLINE` 已下架。
- 预约 `Reservation.status`：`PENDING` 待领取 → `COLLECTED` 已核销 / `CANCELLED` 已取消 / `EXPIRED` 已超时。
- **余量 `available = totalQty - reservedQty - collectedQty` 是派生值，不落库**（BR-11）。
- 审核通过 ≠ 入库（BR-02）；驳回/退回必须原因 ≥5 字，同一接口 `POST /api/admin/items/:id/reject` 同时承载「驳回(PENDING)」与「退回(RECEIVING)」。
- 收货确认可修正实收数量（BR-07），不一致写 `ItemLog QTY_ADJUST`（note：申报 X 件，实收 Y 件），并生成入库编号 `SR-YYYY-NNNN`。
- 预约：整单占用 1～余量，**同一学生最多 2 个未领取预约单（按单计，非按件）**；有效期 **3 天**（`SystemConfig`：`reservation.ttlDays=3`、`reservation.maxPending=2`，`lib/config.ts` 兜底默认值）。
- 下架：存在未核销预约时**禁止**，返回 3006 并带待取消数量（不提供一键取消接口，按 S3-09 Prompt 决议）。
- 核销：整单核销（BR-06），核销前先惰性超时扫描；最后一件核销 → 批次 `CLOSED` 并写 `CLOSE` 日志。
- 领取码：8 位，字符集 `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`（剔除 O/0/I/1），生成前查重。
- 碳减排：`Σ(品类单件估重 × 单位碳因子 × 已核销数量)`，系数存 `Category` 表，**仅公益示意，不构成碳核算**（展示需带口径说明）。
- 日志 `ItemLog.action`：SUBMIT/APPROVE/REJECT/RESUBMIT/RECEIVE/QTY_ADJUST/OFFLINE/CLOSE/BATCH 轨；RESERVE/COLLECT/CANCEL/EXPIRE/CANCEL_BY_OFFLINE 预约轨。时间轴合并二者按时间升序，学生脱敏为「某同学」。

**统一响应与错误码**（`lib/response.ts` + `lib/errors.ts`，HTTP 状态由 `httpStatusOf` 映射）

`{ code, message, data }`；成功 `code:0`。1001 参数校验(400) · 1002 未登录/token 失效(401) · 1003 无权限(403) · 2001 资源不存在(404) · 3001 余量不足 · 3002 状态不允许 · 3003 预约已超时 · 3004 重复核销 · 3005 超未领取上限 · 3006 有未核销预约禁下架（3001–3006 均 409）· 4001 文件不合法(400) · 5000 服务端异常(500)。未知 `/api/*` 返回 `{code:404,message:'接口不存在'}`。

**22 条接口**（完整表见 `docs/02` §3）：auth 3 条（login/logout/me）；字典不单独开接口（品类/驿站随列表接口返回）；items 公开读 2 条（`GET /api/items`、`GET /api/items/:id`）；`POST /api/upload`；提交 2 条（POST /api/items、PATCH /api/items/:id）；my 2 条（donations、reservations）；预约 2 条（POST /api/items/:id/reservations、POST /api/reservations/:id/cancel）；admin 7 条（items、approve、reject、receive、offline、reservations/redeem、reservations/today）；stats 1 条（`GET /api/admin/stats/overview`）。

---

## 5. 架构关键决策（答辩必问，也是改代码的雷区）

1. **并发防超卖 = 单语句条件 UPDATE**：`UPDATE Item SET reservedQty = reservedQty + ? WHERE id=? AND status='ON_SHELF' AND (totalQty - reservedQty - collectedQty) >= ?`，影响行数 0 → 3001。禁止"先查再改"。
2. **所有涉及 `reservedQty/collectedQty` 的写操作都在同一 Prisma 事务内**；A 在 11-27 又把 approve/reject/receive/offline/redeem/cancel 全部改成**事务内 `updateMany({ where: { id, status: 期望值 } })` 条件更新**，影响行数 0 即抛错，消除并发重复扣减/重复收货窗口（commit `b68a352`）。新写流转逻辑请沿用此模式。
3. **超时回收是惰性判定**（无定时任务）：`sweepExpired('user'|'item'|'all', ref?)` 在「我的预约列表」「物品详情」「核销前」「核销台 today」「下架前」「创建预约前」调用；读路径先扫后查。种子带已过期预约用于演示；未触达前仍 PENDING 属正常。
4. **核销四类失败判定顺序**：不存在(2001) → 已核销(3004，文案带首次核销时间与操作人) → 已超时(3003，带件数已释放) → 已取消(3002，带取消时间) → 批次非在架(3002)。必须先 sweep 再判。
5. **预约为按单计数**：创建预约先 `sweepExpired('user')` 再数 PENDING 是否 ≥ maxPending → 3005；再查 item.status → 3002；最后条件更新 → 3001。
6. **权限双层**：路由守卫（页面级）+ 接口中间件（数据级）。`admin.ts` 用 `router.use(requireAuth, requireRole('ADMIN'))` —— **必须 requireAuth 在前**（曾漏挂导致所有管理接口 1002）；`reservations.ts` 两条路由 `requireAuth + requireRole('STUDENT')`；取消/重提等还要校验 `userId === req.user.id`。
7. **zod 双份同步**：前端唯一实现在 `front/src/types/schemas.ts`，`types/index.ts` 只做 `export {...} from './schemas'` 转出——**不要在 index.ts 里再定义同名 schema**（Dec 7 合并后曾残留旧 `loginSchema`，导致 Vite dev 报 `Multiple exports with the same name "loginSchema"`，已修 `26b4ee9`）。后端对应 `backend/src/lib/schema.ts`，改文案/规则两边一起改。
8. **Element Plus 只在后台用**：`element-plus/dist/index.css` 只在 `AdminLayout.vue` 引入，EP 组件在后台视图中按需本地 import，落在 `/admin` 懒加载分包；用户端手写 CSS + `tokens.css`。局部用 `v-loading` 时要 `import { ElLoadingDirective } ... const vLoading = ElLoadingDirective`（未全局注册）。
9. **图片**：前端 canvas 压到长边 1280、质量 0.82，输出 WebP 失败退 JPEG；`POST /api/upload`（multer）存 `uploads/`，文件名需满足 `/^[A-Za-z0-9-]+\.(jpg|jpeg|png|webp)$/`。
10. **前端分层**：页面不直接写 axios（走 `api/*.ts`）；基础组件不引 store/不调接口；业务数据由页面组件持有，Pinia 只存 `user/dict/ui`；`useRequest` 统一四态，`AsyncState` 渲染骨架/错误/空/内容。
11. **401 处理**：http.ts 拦截器清 token 并 `location.assign('/login?redirect=...')` 硬跳转；登录后按 `redirect` 回跳；`/login` 已登录会按角色回 `/admin/items` 或 `/discover`。
12. 顶部运营位（毕业季倒计时）、`api/items.ts`、`api/my.ts`、dashboard 聚合接口（`routes/stats.ts`）由 B/C 实现，本次记忆未逐一改动它们，改动前先读对应文件与 `docs/02`。

---

## 6. 前端页面与组件（现状）

主路由（10 条，全部懒加载）：`/login` `/discover` `/items/:id` `/donate` `/my/records` `/admin/items` `/admin/redeem` `/admin/dashboard` `/403` `/:pathMatch(.*)*`(404)。发现/详情公开可读；donate、my/records 需登录；`/admin/*` 需 `ADMIN`（守卫不符跳 `/403`）。

- 后台壳 `views/admin/AdminLayout.vue`：深色侧栏（物品管理/核销台/统计看板）+ 顶栏（默认"今天是 YYYY-MM-DD"，`uiStore.topbarText` 非空时优先显示，核销台用它显示"驿站名 · 营业中"）+ 退出登录。局部 CSS 变量 + EP 主题变量映射在 `.admin` 上定义。
- 物品管理 `views/admin/items/ItemListView.vue`（A）：五 Tab（待审核/待收货/在架/已驳回/已下架）带计数、搜索标题或入库编号、品类筛选（选项随列表接口返回）、批量通过/驳回（跨页 `reserve-selection` + 底部浮动"已选 N 项"条）、驳回/退回弹窗（≥5 字才可确认）、收货弹窗（可改实收、差额黄条提示留痕）、详情弹窗；每页 10 条、提交时间升序。
- 核销台 `views/admin/redeem/RedeemView.vue`（A）：8 位码输入（自动大写、过滤非字母数字、回车核销、⌫/清空）、成功卡（物品/数量/领取人/批次剩余）+3s 自动清空回焦（新输入会取消清空定时器）、四类失败标签、今日待领取（按到期升序、剩 <24h 标红）、当日核销记录表与"今日已核销 N 单 / M 件"。
- 登录 `views/login/LoginView.vue`（C）：按原型 01 左右分栏、字段级校验（用 `loginSchema`）、5 次失败锁 60s、DEV 下演示账号点击填充。
- 用户端四页（B）：discover / item-detail / donate / my-records；公共件：`AsyncState` 四态、`BlurUpImage` 懒加载+模糊占位、`Timeline` 时间轴、`SiteHeader`。
- 看板 `views/admin/dashboard/DashboardView.vue`（C）：ECharts，消费 `GET /api/admin/stats/overview`（`range` 仅 `quarter`），含碳减排口径说明弹窗。

---

## 7. 当前完成度与遗留

**已完成**
- 功能 F1–F7 全部实现；P0 验收标准逐条走查（见 `docs/01`）；权限矩阵双层落地。
- 文档 01–08 + 需求澄清清单 + 响应式验收 + 项目总结报告 + 答辩大纲与三问 + `screenshots/`（部分页面含 1024/1280/768/375 档截图）。
- 工程化：ESLint flat + Prettier + TS strict + husky + lint-staged + commitlint；`npm run lint`、`format:check`、`type-check`、`build` 均为验收手段。
- 接口冒烟（A 侧曾跑通）：登录/错误密码统一文案/401/403/404/审核/重复审核 3002/收货修正/预约 3005/管理员不可预约 1003/取消/核销/重复核销 3004 带时间与操作人/无效码/下架 3006；并发余量 1 双请求恰一成一败 3001；超时码核销 3003 且数量已释放。

**未做 / 已知不足（详见 `docs/07` §5 与 README 已知限制）**
- P2 未做：CSV 导出、配额制、深色模式、下架后重新上架（OFFLINE→ON_SHELF 明确本期不做）。
- 只支持整单核销（无部分核销）；移动端仅保证"不崩"无专用交互；无自动化测试（仅手工冒烟）；超时回收依赖访问触发；SQLite 不适合公网部署；管理员权限仅两级（不区分驿站）。
- 提交记录存在 4 个作者身份与分工表 A/B/C 不完全对应（`docs/07` §5.8）——答辩前可用 `.mailmap` 归并。
- 文档缺口：1280 全站截图不全、无《测试记录》、演示兜底包（dev.db + uploads）未打包。
- 工作区未跟踪文件：`docs/选题检查清单.docx`、根目录课程细则 PDF（`Web前端期末项目选题与界面设计细化.pdf`）。

---

## 8. 三人分工（模块所有权，详见 `docs/03` 与 `docs/04` §1.1）

| 成员 | 范围 | 独占目录/文件 |
| --- | --- | --- |
| **A** | 后端内核（schema/seed/鉴权/统一响应/错误处理）、预约内核、管理端接口（审核/驳回/收货/下架/核销/today）、物品管理页、核销台页 | `backend/prisma/**`、`backend/src/lib/**`、`backend/src/middleware/**`、`routes/admin.ts`、`routes/reservations.ts`、`views/admin/items`、`views/admin/redeem` |
| **B** | 设计 token 与基础组件库、发现页、详情与预约、捐赠登记、我的记录与履历、动效与响应式、`items.ts`/`my.ts` 接口与 upload | `views/discover`、`item-detail`、`donate`、`my-records`、`components/**`、`styles/**`、`routes/items.ts`、`routes/my.ts` |
| **C** | 登录与 403/404、统计看板（页 + `routes/stats.ts`）、需求/总结文档、演示视频、答辩材料 | `views/login`、`views/admin/dashboard`、`routes/stats.ts`、`docs/` 主笔 |
| 共用（A 统一维护） | `backend/src/index.ts`、`front/src/router/**`、`api/http.ts`、`stores/**`、`types/**` | 需要改先评估影响面 |

> `schema.prisma` 唯一修改人是 A；跨人改表先对齐。`routes/auth.ts` 按 S3-04 契约由 A 先实现、C 合并后接管维护。

---

## 9. 接手建议（按顺序）

1. `git checkout Develop` → 读本文件 → 读 `docs/02` §3 接口表与文末代码地图 → 读 `docs/04` §1.1 文件边界。
2. 跑通三步启动；用 `admin/admin123` 走一遍「物品管理 → 核销台」，用 `2022010101/123456` 走一遍「发现 → 详情 → 预约 → 我的记录」。
3. 任何 UI 改动以 `prototype/*.html` 为准（不许私自增删原型内容）；交互细节写在每个原型的「交互说明」里。
4. 改后端：新路由记得在 `index.ts` 挂载顺序正确、参数走 `validate({ body/query })`、业务错误一律 `throw new BizError(code, '中文文案')`，不要在路由里直接写 `res.json({code:...})`。
5. 改流转：事务 + 条件更新；涉及余量再回读派生值。
6. 提交前：`npm run type-check && npm run lint && npm run build`；commit message 走 `type(scope): 描述`；改完如涉及种子/账号/端口约定，同步 README 与 `docs/02`。
7. 若继续做 P2 / 改进：优先 CSV 导出（`GET /api/admin/items/export` 一条接口）与自动化测试（supertest + 临时 SQLite，5 条接口级用例），方案见 `docs/07` §5。

---

## 10. 记忆文件位置

- 工作区记忆：`.workbuddy/memory/2026-11-22.md`（A 开发阶段日志）、`.workbuddy/memory/MEMORY.md`（常驻要点）、`.workbuddy/memory/HANDOFF.md`（本文件副本）
- 关键修复记录：`26b4ee9`（合并残留重复导出 `loginSchema`）、`b68a352`（事务内条件更新加固）、`cdb0cf0`（v-loading 指令 + 核销自动清空定时器）
- 权威事实来源始终以 `docs/01–08` 与代码为准；本文件是导航与避坑索引，冲突时以 `docs/` 与 `Develop` 代码为准。
