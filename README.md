# 钱塘流物 · 校园旧物捐赠平台

面向本校毕业季的闲置物品捐赠与领取平台：捐赠登记 → 管理员审核 → 驿站收货 → 浏览预约 → 凭码核销，每件物品的流转履历可查。

需求、架构、分工与开发记录见 [`docs/`](docs/)，静态原型入口为 [`prototype/00-原型总览.html`](prototype/00-原型总览.html)（双击即可打开）。

---

## 技术栈

| 层 | 选型 |
| --- | --- |
| 前端 | Vue 3.4 + TypeScript（strict）+ Vite 5 + Vue Router 4 + Pinia + axios + zod |
| UI | 用户端手写 CSS + 设计 token；后台 Element Plus |
| 图表 | ECharts 5 |
| 后端 | Node.js 20 + Express 4 + Prisma 6 |
| 数据库 | SQLite（文件库，随项目落在 `project/backend/prisma/dev.db`） |
| 认证 | JWT + bcryptjs |
| 包管理 | npm workspaces（`project/front` + `project/backend`） |

运行环境只需要两样：**Node.js ≥ 20.10** 与随 Node 一起安装的 **npm**。不需要单独安装数据库服务。

---

## 目录说明

```text
campus-donate/
├── project/
│   ├── front/        前端工程（Vue 3 用户端 + /admin 后台）
│   └── backend/      后端工程（Express + Prisma + SQLite + 上传目录）
├── scripts/          一键启动脚本与 Node 版本校验
├── prototype/        静态原型（10 个 HTML 页面，无需服务器）
├── docs/             需求说明书、架构说明、分工、开发 Prompt 集
└── package.json      workspace 根入口，所有命令在此目录执行
```

| 文档 | 内容 |
| --- | --- |
| [01 项目需求说明书](docs/01-项目需求说明书.md) | 用户故事、双轨状态机、验收标准、权限矩阵、各功能实现要点 |
| [02 数据结构与系统架构说明](docs/02-数据结构与系统架构说明.md) | ER 图与 7 张表、22 条接口、设计决策、实测踩坑、代码地图 |
| [03 三人分工与贡献说明](docs/03-三人分工与贡献说明.md) | 模块归属、周计划、答辩分工 |
| [05 响应式适配验收](docs/05-响应式适配验收.md) | 断点策略与 8 页 × 6 档实测结果 |
| [06 演示视频脚本与分镜](docs/06-演示视频脚本与分镜.md) | 7 分 30 秒分镜与录制准备 |

---

## 三步启动

前提：终端已能执行 `node -v`，且输出为 `v20.10.0` 或更高（低于 20 会看到明确报错，见「常见问题」第 1 条）。在仓库根目录依次执行：

```bash
# 1. 安装依赖
npm ci

# 2. 生成后端环境变量文件
cp project/backend/.env.example project/backend/.env

# 3. 建表 + 灌入演示数据 + 起服务
npm run db:push && npm run db:seed && npm run dev
```

第三步最后会同时拉起两个进程：

| 服务 | 地址 |
| --- | --- |
| 前端（用户端 + `/admin` 后台） | http://localhost:5173 |
| 后端 API | http://localhost:3001 |

浏览器打开 http://localhost:5173 即进入发现页；用下方演示账号登录后可预约、捐赠，管理员可进后台审核与核销。

> **Windows 注意**：命令提示符（cmd）没有 `cp`，第 2 步换成 `copy project\backend\.env.example project\backend\.env`；PowerShell 5.1 不支持 `&&`，第 3 步拆成三行依次执行 `npm run db:push`、`npm run db:seed`、`npm run dev`。仍然是同样的三步，命令形式不同而已。
>
> `.env` 里 `JWT_SECRET` 留空时后端会退回内置的开发密钥，仅够课程演示；对外使用前请填一个足够长的随机字符串。

---

## 演示账号

登录凭证是**学号 + 密码**，不是邮箱。账号由种子脚本创建，执行过 `npm run db:seed` 后即可使用。

| 角色 | 学号 | 密码 | 用途 |
| --- | --- | --- | --- |
| 系统管理员 | `admin` | `admin123` | 审核、收货入库、核销、统计看板 |
| 驿站管理员 | `admin02` | `admin123` | 同上，第二个管理员账号 |
| 学生 | `2022010101` ~ `2022010109` | `123456` | 九名学生，各有捐赠与预约记录 |
| 学生（空状态） | `2023010202` | `123456` | 无任何记录，用于演示空列表 |

**演示数据来源**：全部由 `project/backend/prisma/seed.ts` 生成的自建模拟数据，包含 80 个批次、30 条预约、六类物品与两个驿站。随机数使用固定种子，每次重建结果一致。数据不来自任何真实业务，仅用于课程演示与答辩。

---

## 常见问题

**1. Node 版本低于 20 会怎样？**

`npm run db:push / db:seed / dev` 启动前会校验版本，直接给出可照做的提示并退出，不会抛出难懂的调用栈：

```text
[钱塘流物] Node 版本过低：当前 v18.19.0，需要 v20.10 或更高。
        安装 Node 20 LTS：https://nodejs.org/zh-cn/download
        用 nvm 的同学：nvm install 20 && nvm use 20
        切换版本后重新执行 npm ci。
```

**2. 端口 5173 / 3001 被占用？**

5173 被占用时 Vite 会自动换到 5174，看终端里 `Local: http://localhost:端口/` 打印的实际地址即可。3001 被占用时后端会报 `EADDRINUSE` 并退出，需要先释放：Windows 用 `netstat -ano | findstr :3001` 拿到 PID，再 `taskkill /PID <PID> /F`；macOS / Linux 用 `lsof -i :3001` 后 `kill <PID>`。

**3. 想清空数据重来一次？**

```bash
npm run db:reset
```

会删表重建并重新灌种子，一次完成，无需手动删 `dev.db`。

**4. `npm run db:seed` 提示"已存在 80 个批次，跳过物品与预约生成"？**

这是正常行为：种子脚本幂等，字典与账号会照常对齐，已有批次不会重复生成。若要重来，用第 3 条的 `db:reset`。

**5. `npm ci` 报 `EPERM`？**

Windows 上常见两种来源，都按下面两步处理：先关掉终端里还跑着的 dev 与编辑器占用，再换一个缓存目录重装。

```powershell
Remove-Item -Recurse -Force node_modules
npm ci --cache "$env:TEMP\npm-cache"
```

报错路径里带 `node_cache` 的，就是 npm 缓存目录不可写，靠 `--cache` 换目录即可；后面的命令照常执行。

**6. 登录提示学号或密码错误？**

先确认 `.env` 已生成（第 2 步）、`npm run db:seed` 跑过且结尾打印了"种子完成"。再确认输入的是上表中的学号与密码，密码区分大小写。

**7. 上传的图片显示不出来？**

图片落在 `project/backend/uploads/`，由后端 3001 提供 `/uploads` 静态访问。请确认 `npm run dev` 的两个进程都还活着（终端里前后端日志都在滚动），并确认该目录存在且可写。

**8. 前端页面能开，但列表一直报错 / 返回 401？**

后端没起来或 3001 端口不是本项目后端。看终端里 `[钱塘流物·后端] http://localhost:3001` 这行是否打印；若 3001 被别的程序占用，按第 2 条处理。

---

## 已知限制

- **SQLite 不适合公网部署**：单文件、单写者，适合本机课程演示，不支持多实例并发写入，也未做备份与迁移管理。
- **未做移动端专用交互**：设计基准 1280 桌面端，小屏可用但未针对触屏重排交互与组件。
- **CSV 导出未实现**：列表与看板只提供页面展示，导出功能属 P2 范围外。
- 深色模式与配额制同样属 P2 范围外，未实现。

---

## 说明

项目内所有数据均为自建模拟数据，仅用于课程演示，不代表任何真实业务数据。碳减排系数取自公开文献的量级估算，用于公益可视化表达，不构成碳核算依据。
