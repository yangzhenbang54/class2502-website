08 — Development Roadmap

版本：v1.1　最后更新：2026-07-25　角色：Technical Project Manager / Senior Full Stack Engineer / Agile Development Lead

------------------------------------------------------------------------

0. 文档说明与修订记录

本路线图的编制依据是仓库中的全部设计文档：`00_PRD.md`、`01_Architecture.md`、`02_Database.md`（含 `02_Database_Review.md`）、`03_API.md`、`04_Design_System.md`、`05_Coding_Standard.md`、`06_Deployment.md`、`07_Security.md`。

**v1.0 → v1.1 修订说明**：`00_PRD.md` 与 `01_Architecture.md` 此前解析失败，本次已成功读取原文，据此对 v1.0 版本做了以下修正：

- **补齐遗漏的 MVP 模块**：PRD 第二十一节"第一期 MVP"明确列出**搜索**为第一版必须交付项（登录/Dashboard/通知/课程中心/文件下载/班级成员/相册/搜索/后台，共 9 项），v1.0 遗漏了"搜索"，v1.1 已在 Phase 5、第 5/6 章补回。
- **修正 Future Roadmap**：PRD 第二十二节给出了明确的 V2（活动报名、在线签到、班费公示、课程评价、AI 课程总结、消息通知）与 V3（AI 学习助手、AI 智能搜索、学院扩展、多班级支持、多学院支持、校友系统、毕业纪念册）清单，与 v1.0 中依据 `02_Database_Review.md` 推测的版本内容不完全一致，第 10 章已按 PRD 原文重写，并标注哪些已有数据库技术预留、哪些尚无 Schema 设计。
- **发现并记录 PRD 内部的一处矛盾**：PRD 第三节"目标用户 → 普通学生"将"活动报名"列为学生基础权限，但第二十一节 MVP 清单未包含活动中心，第二十二节又明确把"活动报名 / 在线签到"列为 V2 功能。本路线图采用**更具体、更靠后写成的两处（第 21、22 节）作为范围依据**，即活动系统仍按 P1/Iteration 处理，不纳入 V1 MVP；如产品侧希望调整，请在 Phase 5 启动前明确澄清。
- **发现 01_Architecture.md 与 05_Coding_Standard.md 的组件命名差异**：Architecture 第 4 节给出的目录示例使用 PascalCase 组件文件名（如 `components/dashboard/NoticeCard.tsx`），Coding Standard 第 3.1 节明确要求组件文件统一用 kebab-case（如 `notice-card.tsx`）并按 `components/features/<模块>/` 分组。两文档路由本身不冲突（Next.js 路由组 `(dashboard)` 不影响实际 URL，与 Architecture 第 6 节路由表一致），但组件文件组织方式不同。本路线图**以 05_Coding_Standard.md 为准**（更详细、专为编码规范制定），Architecture 的目录示例仅作概念参考。
- **发现 Dashboard 所需数据尚缺 Schema**：PRD 第六节要求 Dashboard 展示"最近 DDL""考试倒计时"，但 `02_Database.md` 现有表结构中没有作业截止日期（DDL）或考试安排的字段/表（`courses.schedule` 仅有每周上课时间）。该缺口已记录在 Phase 2 风险点中，建议在 Phase 2 启动前由产品/数据库侧补充设计，或在 V1 中降级为"仅展示课程表与通知，不做 DDL/倒计时"。

以上修订均已同步应用到下文各章节，不再需要额外核对 PRD/Architecture 原文（除非后续产品侧对第三点矛盾给出明确澄清）。

------------------------------------------------------------------------

1. Development Strategy

1.1 总体策略

采用 **MVP → Iteration → Enhancement** 三段式递进策略，而非一次性交付全部功能。

    MVP（最小可用）        Iteration（迭代完善）      Enhancement（高级增强）
    ────────────────       ────────────────────       ──────────────────────
    登录 + 权限骨架         活动报名 / 学习资源库       AI 学习助手 / 智能搜索
    Dashboard 入口          相册与活动联动              多班级 / 多学院扩展
    通知 / 课程 / 文件      后台管理完善                Realtime 推送
    成员 / 相册（基础）     UI/UX 打磨、无障碍           审计日志、监控告警
    后台（基础 CRUD）       性能与移动端优化             pgvector 知识库

1.2 为什么采用该顺序

  依据                                     结论
  ---------------------------------------- ------------------------------------------------------------------
  05_Coding_Standard.md：YAGNI / KISS      不提前实现 V2/V3 功能，先交付"够用"的版本，避免过度设计
  02_Database.md：数据依赖链               `roles → students → profiles` 是所有业务表的前置依赖，必须最先建成
  07_Security.md：纵深防御第 2/3 层        Auth（身份认证）与 RLS（数据库授权）是后续任何业务功能的安全前提，必须先行
  03_API.md：调用方式决策表                Server Component 读 / Server Action 写 的模式一旦在 Phase 0-1 确立，后续所有模块复用同一套骨架，减少返工
  04_Design_System.md：AppShell 结构       Sidebar / TopBar / 移动端导航属于"容器级"UI，必须先于任何业务页面存在，否则每个模块都要重复搭建布局
  06_Deployment.md：三环境体系             Development / Staging / Production 的 Supabase 项目彼此独立，越早建立环境隔离，后期 migration 风险越低
  用户明确的 MVP 清单                      登录 / Dashboard / 通知 / 课程 / 文件 / 成员 / 相册 / 后台 是第一版必须交付的最小闭环，其余（活动报名、学习资源库、AI）延后

1.3 开发节奏原则

- **每个 Phase 都是可独立验收、可部署到 Preview 环境的增量**，不允许"半成品跨 Phase"。
- **先垂直打通，再水平复制**：Phase 1（认证）到 Phase 3（通知）先把"数据库 → RLS → Server Action → UI"全链路跑通一次，形成模板，Phase 4/5 的其余模块复用该模板，速度会显著加快。
- **Issue #1 / #2（见 02_Database_Review.md）必须在 Phase 0 完成**：`albums.activity_id`、`students.password_changed_at` 是数据库审核中标记的阻塞项，若不在建表阶段一次性加入，后续要做破坏性 migration。

------------------------------------------------------------------------

2. Milestone Overview

  Phase   名称                        核心交付物                                MVP 范围
  ------- --------------------------- ----------------------------------------- ----------
  0       Project Foundation          项目骨架 + 数据库基础表 + CI/CD 打通       ✅ 基础设施
  1       Authentication System       学号登录 + 首次改密 + 权限中间件           ✅
  2       Dashboard                   AppShell + 首页信息聚合                    ✅
  3       Core Content                通知系统 + 班级成员                        ✅
  4       Learning System             课程 + 课件 + 文件中心（+ 学习资源，P1）   ✅（课程/课件/文件）+ P1（资源库）
  5       Community System            相册 + 照片 + 全局搜索（+ 活动系统，P1）   ✅（相册/搜索）+ P1（活动）
  6       Admin System                后台管理（学生管理/角色/密码重置/导入）    ✅
  7       Optimization                性能、无障碍、移动端、监控、审计日志       P1/P2
  8       Production Launch           生产环境上线、安全自测、备份验证            ✅

依赖关系（不可跳过的顺序）：

    Phase 0 ──▶ Phase 1 ──▶ Phase 2 ──▶ Phase 3 ──┬─▶ Phase 4 ──┐
                                                    └─▶ Phase 5 ──┼─▶ Phase 6 ──▶ Phase 7 ──▶ Phase 8
                                                                  ┘

Phase 4 与 Phase 5 在 Phase 3 完成后可并行开发（不同数据表、不同目录，互不冲突）；Phase 6 依赖 Phase 3/4/5 的数据模型均已存在。

------------------------------------------------------------------------

3. Phase 详情

------------------------------------------------------------------------

## Phase 0 — Project Foundation

**目标**：搭建可运行、可部署、符合 05_Coding_Standard.md 规范的项目骨架，并完成数据库基础表（roles / students / profiles）与 Issue #1、#2 的修复，使后续所有 Phase 有稳定地基。

**涉及功能**：无业务功能，纯基础设施。

**依赖文档**：01_Architecture.md（架构决策，需二次核对）、02_Database.md、02_Database_Review.md、05_Coding_Standard.md、06_Deployment.md

### 开发任务列表

**Task-001　初始化 Next.js 15 项目**
- 目标：创建符合 05_Coding_Standard.md 2.1 节目录结构的项目骨架
- 前置条件：无
- 涉及文件：`package.json`、`app/`、`components/`、`lib/`、`hooks/`、`types/`、`tsconfig.json`、`next.config.ts`
- 技术要求：Next.js 15 App Router；TypeScript `strict: true`、`noUncheckedIndexedAccess: true`（见 05_Coding_Standard.md 4.1）
- 完成标准：`npm run dev` 成功启动；空白首页可访问

**Task-002　配置 Tailwind + shadcn/ui + Design Tokens**
- 目标：接入 04_Design_System.md 定义的色板、字体、圆角、阴影体系
- 前置条件：Task-001
- 涉及文件：`tailwind.config.ts`、`app/globals.css`、`components/ui/`
- 技术要求：CSS Variables 方式接入 Primary `#2563EB`、Zinc 中性色；Geist / Geist Mono 字体（`next/font`）；圆角体系（Button 10px / Card 16px / Dialog 20px）
- 完成标准：`bg-primary`、`text-muted-foreground` 等语义 class 可用；示例页面视觉与 Design System 一致

**Task-003　配置 Supabase 本地开发环境**
- 目标：本地 Supabase CLI 环境可用，作为 Development 环境数据库
- 前置条件：Task-001
- 涉及文件：`supabase/config.toml`、`.env.local`、`.env.example`
- 技术要求：遵循 06_Deployment.md 2.2 节"三环境隔离"原则，Development 使用独立 Supabase 实例
- 完成标准：`npx supabase start` 成功；本地 Studio 可访问

**Task-004　创建基础表 migration：roles / students / profiles**
- 目标：落地 02_Database.md 2.1-2.3 节表结构，并同步修复 02_Database_Review.md 的 Issue #2
- 前置条件：Task-003
- 涉及文件：`supabase/migrations/xxx_create_roles.sql`、`xxx_create_students.sql`（含 `password_changed_at` 字段）、`xxx_create_profiles.sql`
- 技术要求：UUID 主键、`student_id` CHECK 约束 `^\d{6}$`、`roles` 初始数据 INSERT；`students.email` 按 Issue #5 设为 `NOT NULL`
- 完成标准：`npx supabase db reset` 无报错；`roles` 表含 3 条初始角色数据

**Task-005　编写 handle_new_user() 触发器**
- 目标：`auth.users` 新增记录时自动创建 `students` + `profiles`
- 前置条件：Task-004
- 涉及文件：`supabase/migrations/xxx_handle_new_user_trigger.sql`
- 技术要求：`SECURITY DEFINER` 函数 + `AFTER INSERT ON auth.users` 触发器
- 完成标准：手动在 Supabase Studio 插入测试 `auth.users` 记录，自动生成对应 `students` 行

**Task-006　配置 ESLint / Prettier / TypeScript 质量门禁**
- 目标：落地 05_Coding_Standard.md 4.1、06_Deployment.md 7.2 的质量门禁
- 前置条件：Task-001
- 涉及文件：`.eslintrc`、`package.json`（`lint` / `typecheck` / `prebuild` scripts）
- 技术要求：`tsc --noEmit`、`next lint` 均可独立运行且通过
- 完成标准：`npm run check` 通过

**Task-007　建立 GitHub 仓库 + Vercel 项目连接**
- 目标：落地 06_Deployment.md 3.1-3.2 节 CI/CD 基础
- 前置条件：Task-001~006
- 涉及文件：`.github/`（可选 Dependabot 配置）、`vercel.json`（可选）
- 技术要求：main 分支自动部署 Production，PR 自动生成 Preview
- 完成标准：首次 push 后 Vercel 生成可访问的 Preview URL

**Task-008　编写 CLAUDE.md 项目指令文件**
- 目标：为 Claude Code 提供项目级上下文（架构摘要、禁止项、命名规范速查）
- 前置条件：Task-001~007
- 涉及文件：`CLAUDE.md`
- 技术要求：摘录 05_Coding_Standard.md 关键铁律（Server Component First、禁止 `any`、禁止 Client 直连 Supabase 等）
- 完成标准：CLAUDE.md 可被 Claude Code 正确加载并在后续 Task 中生效

### 验收标准
- `npm run dev` / `npm run build` / `npm run check` 全部通过
- 本地 Supabase 数据库含 `roles`、`students`、`profiles` 三张表，RLS 尚未启用（留待 Phase 1）
- Vercel Preview 部署成功可访问
- 目录结构与 05_Coding_Standard.md 2.1 节完全一致

### 风险点
- 若 01_Architecture.md 实际内容与本 Phase 假设的技术栈（Next.js 15 + Supabase + Vercel）不符，需在本 Phase 开始前重新核对并调整
- Supabase 本地 CLI 版本与生产版本不一致可能导致 migration 行为差异，需锁定 CLI 版本号

------------------------------------------------------------------------

## Phase 1 — Authentication System

**目标**：实现"学号 + 密码"登录、首次登录强制改密、Session 管理与路由保护，落地 07_Security.md 第 3 章全部要求。

**涉及功能**：登录、登出、首次改密、已登录改密、`getCurrentUser`、路由中间件

**依赖文档**：02_Database.md 4.2 节（RLS）、02_Database_Review.md Issue #2/#3、03_API.md 第 2 章、07_Security.md 第 3 章

### 开发任务列表

**Task-009　实现 students / profiles RLS 策略**
- 目标：落地 02_Database.md 4.2.2-4.2.3 节策略 SQL
- 前置条件：Task-004、Task-005
- 涉及文件：`supabase/migrations/xxx_rls_students_profiles.sql`
- 技术要求：`get_user_role()` / `is_committee_or_admin()` / `is_admin()` 辅助函数；`students` UPDATE 策略禁止修改 `role_id`
- 完成标准：以匿名角色查询 `students` 返回全部行（脱敏字段另行处理）；以学生身份尝试修改他人 `role_id` 被拒绝

**Task-010　实现 Supabase Client 三层封装**
- 目标：落地 05_Coding_Standard.md 11.1 节
- 前置条件：Task-003
- 涉及文件：`lib/supabase/client.ts`、`lib/supabase/server.ts`、`lib/supabase/admin.ts`
- 技术要求：`admin.ts` 使用 `SERVICE_ROLE_KEY`，不得被任何 Client Component 引用
- 完成标准：三个 Client 均可正确初始化；`admin.ts` 仅在 `lib/actions/admin.ts` 中被引用（ESLint 规则或人工审查确认）

**Task-011　实现 getCurrentUser() 与学号邮箱登录机制**
- 目标：落地 02_Database_Review.md Issue #3 推荐方案与 03_API.md 2.4 节
- 前置条件：Task-009、Task-010
- 涉及文件：`lib/auth.ts`
- 技术要求：`{studentId}@class2502.njue.edu.cn` 拼接规则；返回 `CurrentUser` 类型（含 role / permissionLevel / profile）
- 完成标准：单元测试覆盖"已登录"“未登录”两种路径

**Task-012　实现 lib/actions/auth.ts**
- 目标：落地 03_API.md 2.1-2.3、2.5 节全部 Server Action
- 前置条件：Task-011
- 涉及文件：`lib/actions/auth.ts`、`lib/validations/auth.ts`
- 技术要求：`login` / `changePasswordOnFirstLogin` / `logout` / `changePassword`；Zod Schema 校验学号格式与密码长度；错误码遵循 `ActionResult<T>` 统一格式
- 完成标准：本地手动测试登录成功/失败/首次改密三种路径均返回预期结构

**Task-013　实现登录页 UI**
- 目标：落地 04_Design_System.md 组件规范
- 前置条件：Task-012、Task-002
- 涉及文件：`app/(auth)/login/page.tsx`、`components/features/auth/login-form.tsx`
- 技术要求：React Hook Form + Zod；Input/Button 使用 shadcn/ui 定制版；错误信息不区分"学号不存在"与"密码错误"（防枚举，见 07_Security.md 3.1）
- 完成标准：正确学号密码可登录跳转 Dashboard；错误提示统一文案

**Task-014　实现强制改密页与 Auth Middleware**
- 目标：落地 03_API.md 2.2 节流程 + 07_Security.md 3.3 节
- 前置条件：Task-013
- 涉及文件：`middleware.ts`、`app/(auth)/change-password/page.tsx`
- 技术要求：`password_changed_at IS NULL` 时，除改密页外全部路由重定向；未登录用户访问 `(dashboard)` 路由组重定向到 `/login`
- 完成标准：新建学生首次登录被强制引导至改密页，改密后可正常进入 Dashboard

### 验收标准
- 学号 + 密码可登录，首次登录强制改密流程符合 PRD 引用原文"首次登录必须修改密码"
- 未登录直接访问任意 `(dashboard)` 路由被重定向
- `SERVICE_ROLE_KEY` 未出现在任何浏览器可达的代码路径中（人工审查 + 打包产物 grep 确认）

### 风险点
- 学号邮箱域名 `@class2502.njue.edu.cn` 若与 01_Architecture.md / PRD 实际约定不一致，需在本 Phase 开始前核实
- Supabase Auth 默认邮箱确认逻辑需显式关闭（见 02_Database_Review.md 5.5），遗漏会导致管理员批量建号后学生无法登录

------------------------------------------------------------------------

## Phase 2 — Dashboard

**目标**：搭建 AppShell（Sidebar / TopBar / 移动端底部导航）与 Dashboard 首页信息聚合，作为所有业务模块的容器。

**涉及功能**：Dashboard 首页、导航壳、Empty State / Skeleton 组件库

**依赖文档**：04_Design_System.md 第 9 章（Layout System）、05_Coding_Standard.md 5.2-5.3 节

### 开发任务列表

**Task-015　实现 AppShell 桌面端布局**
- 目标：落地 04_Design_System.md 9.1 节
- 前置条件：Phase 1 完成
- 涉及文件：`app/(dashboard)/layout.tsx`、`components/layout/sidebar.tsx`、`components/layout/top-bar.tsx`
- 技术要求：Sidebar `w-[240px]`，直角（`rounded-none`）；导航项 Active 态 `bg-zinc-100`
- 完成标准：≥1024px 视口下 Sidebar + 主内容区正确渲染，导航项高亮当前路由

**Task-016　实现移动端布局（Drawer + 底部导航）**
- 目标：落地 04_Design_System.md 9.2 节
- 前置条件：Task-015
- 涉及文件：`components/layout/mobile-nav.tsx`、`components/layout/bottom-nav.tsx`
- 技术要求：`<1024px` 时 Sidebar 变为可滑出 Drawer；底部导航 `h-16` 固定
- 完成标准：iOS Safari / Android Chrome 实机或模拟器验证导航可用

**Task-017　实现通用 Empty State / Skeleton 组件**
- 目标：落地 04_Design_System.md 8.9-8.10 节，供后续所有列表页复用
- 前置条件：Task-002
- 涉及文件：`components/common/empty-state.tsx`、`components/common/skeleton-*.tsx`
- 技术要求：Skeleton 形状匹配目标内容布局（列表/卡片/头像/标题四种预设）
- 完成标准：Storybook 或独立预览页可展示四种 Skeleton 形态

**Task-018　实现 Dashboard 首页数据聚合**
- 目标：落地 PRD 第六节 Dashboard 展示项：今日日期、今日课程、最近通知、最近活动、班级公告、快捷入口、最近上传文件
- 前置条件：Task-015、Phase 3/4 的数据表需已存在（可先用占位数据）
- 涉及文件：`app/(dashboard)/page.tsx`
- 技术要求：Server Component 直接查询，`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`
- 完成标准：登录后首页展示至少 5 类信息卡片，含 Loading 态与空数据态
- **范围说明**：PRD 同节还要求"最近 DDL""考试倒计时"，但现有 `02_Database.md` 未设计作业截止日期/考试安排的表或字段（`courses.schedule` 仅含每周固定上课时间）。V1 本 Task **不实现** DDL/考试倒计时卡片，待产品侧确认数据来源（例如复用 `notices.category='academic'` 近似展示，或新增 `assignments`/`exams` 表）后再补充，记入 Iteration

**Task-019　实现 AuthContext + useCurrentUser Hook**
- 目标：落地 05_Coding_Standard.md 9.3 节
- 前置条件：Task-011
- 涉及文件：`lib/auth-context.tsx`、`hooks/use-current-user.ts`
- 技术要求：Context 数量不超过 3 个（全局约束）
- 完成标准：任意 Client Component 内可通过 `useAuth()` 获取当前用户角色

### 验收标准
- Dashboard 首页在桌面端与移动端均可正确渲染
- 侧边栏"后台管理"入口仅对 `class_committee` / `admin` 可见
- Lighthouse 移动端可用性分数 ≥ 90（初测，非最终优化目标）

### 风险点
- Dashboard 聚合查询若在 Phase 3/4 数据表就绪前提前开发，需用 Mock 数据占位，避免后续接口联调返工
- PRD 要求的"最近 DDL""考试倒计时"两项在现有数据库设计中无对应数据源，属于文档间缺口（见第 0 章修订说明），需要产品/数据库侧决策后才能排期，避免 Claude Code 在缺乏依据时自行假设表结构

------------------------------------------------------------------------

## Phase 3 — Core Content（通知 + 班级成员）

**目标**：交付 MVP 清单中的"通知"与"成员"两大模块，验证"Server Component 读 + Server Action 写"的标准模式。

**涉及功能**：通知列表/详情/发布/编辑/删除（软删除）、班级成员列表

**依赖文档**：02_Database.md 2.6 节、03_API.md 第 4 章、07_Security.md 5.2 节

### 开发任务列表

**Task-020　创建 notices 表 migration + RLS**
- 目标：落地 02_Database.md 2.6 节 + 4.2.4 节策略
- 前置条件：Phase 0
- 涉及文件：`supabase/migrations/xxx_create_notices.sql`
- 技术要求：`is_published` / `is_pinned` / `category` 字段；作者或 admin 可改/删
- 完成标准：`db reset` 无误；RLS 验证脚本（07_Security.md 5.4）通过

**Task-021　实现 lib/actions/notice.ts**
- 目标：落地 03_API.md 4.3-4.5 节
- 前置条件：Task-020
- 涉及文件：`lib/actions/notice.ts`、`lib/validations/notice.ts`
- 技术要求：`createNotice` / `updateNotice` / `deleteNotice`（软删除）；权限检查 `class_committee`/`admin`
- 完成标准：学生账号调用 `createNotice` 返回 `PERMISSION_DENIED`

**Task-022　实现通知列表页 + 详情页**
- 目标：落地 03_API.md 4.1-4.2 节查询模式
- 前置条件：Task-021
- 涉及文件：`app/(dashboard)/notices/page.tsx`、`app/(dashboard)/notices/[id]/page.tsx`、`components/features/notice/notice-card.tsx`
- 技术要求：分页、置顶排序、分类过滤；应用层过滤 `deleted_at IS NULL`（Issue #4 推荐方案）
- 完成标准：学生仅见已发布通知；班委/admin 可见全部（含草稿）

**Task-023　实现通知发布/编辑表单**
- 目标：落地 05_Coding_Standard.md 12.2 节表单标准模板
- 前置条件：Task-022
- 涉及文件：`components/features/notice/notice-form.tsx`
- 技术要求：React Hook Form + Zod + shadcn/ui Form；Markdown 正文输入
- 完成标准：班委发布通知后列表页实时可见（`revalidatePath`）

**Task-024　实现班级成员列表页**
- 目标：落地 03_API.md 3.4 节
- 前置条件：Phase 1
- 涉及文件：`app/(dashboard)/members/page.tsx`、`components/features/member/member-card.tsx`
- 技术要求：**不返回** `email`/`phone`/`birthday`/`social_links` 等 Level 3 敏感字段（07_Security.md 9.2）
- 完成标准：成员列表渲染正常；接口响应体人工核查确认无敏感字段泄露

**Task-025　实现个人资料页（查看 + 编辑自己）**
- 目标：落地 03_API.md 3.1-3.3 节
- 前置条件：Task-024
- 涉及文件：`app/(dashboard)/profile/page.tsx`、`lib/actions/student.ts`
- 技术要求：`updateProfile` / `uploadAvatar`（Storage `avatars` bucket，2MB 限制）
- 完成标准：学生可修改昵称/简介/爱好等字段，不可修改 `role_id`

### 验收标准
- 通知与成员两个模块的读/写全链路（DB → RLS → Server Action → UI）均已跑通，作为后续 Phase 4/5 的复用模板
- 软删除的通知不出现在任何前台列表中
- Markdown 正文经安全渲染（`react-markdown` + `rehype-sanitize`），无 XSS 风险

### 风险点
- Markdown 渲染若未接入 sanitize 库，属于 07_Security.md 11.1 节明确要求的 XSS 防护缺口，必须在本 Phase 内闭环，不得推迟

------------------------------------------------------------------------

## Phase 4 — Learning System（课程 + 课件 + 文件中心 / 学习资源为 P1）

**目标**：交付 MVP 清单中的"课程"与"文件"模块；"学习资源"库作为 P1 在同一 Phase 尾声视进度决定是否并入本次发布。

**涉及功能**：课程列表/详情、课件上传下载、通用文件中心（P0）；学习资源库（P1）

**依赖文档**：02_Database.md 2.4-2.5、2.12 节、03_API.md 第 5、6、7 章

### 开发任务列表

**Task-026　创建 courses / course_files 表 migration + RLS**
- 前置条件：Phase 0
- 涉及文件：`supabase/migrations/xxx_create_courses.sql`
- 技术要求：`schedule` JSONB 结构；`course_files` 级联删除
- 完成标准：`db reset` 无误

**Task-027　实现课程 CRUD Server Action + 列表/详情页**
- 前置条件：Task-026
- 涉及文件：`lib/actions/course.ts`、`app/(dashboard)/courses/page.tsx`、`app/(dashboard)/courses/[id]/page.tsx`
- 技术要求：落地 03_API.md 5.1-5.3 节；`class_committee`/`admin` 可管理
- 完成标准：课程卡片按 `sort_order` 排序展示，颜色标签正确渲染

**Task-028　实现课件上传/下载**
- 前置条件：Task-027
- 涉及文件：`lib/actions/course.ts`（`uploadCourseFile`/`deleteCourseFile`）、`components/features/course/course-file-list.tsx`
- 技术要求：Storage bucket `course-files`，50MB 限制，文件名消毒（07_Security.md 8.3）
- 完成标准：上传的课件可在课程详情页正确下载

**Task-029　创建 files 表 migration + RLS + Storage 桶**
- 前置条件：Phase 0
- 涉及文件：`supabase/migrations/xxx_create_files.sql`
- 技术要求：`folder_path` 目录结构；Storage bucket `files`
- 完成标准：`db reset` 无误；Storage 权限策略生效

**Task-030　实现文件中心 UI + 下载 Route Handler**
- 前置条件：Task-029
- 涉及文件：`app/(dashboard)/files/page.tsx`、`app/api/download/file/[id]/route.ts`
- 技术要求：落地 03_API.md 7.3 节，`Content-Disposition: attachment` 响应头，下载计数自增
- 完成标准：文件可按文件夹浏览、下载后 `download_count` 正确递增

**Task-031（P1）　创建 resources 表 + 学习资源库 UI**
- 前置条件：Task-030
- 涉及文件：`supabase/migrations/xxx_create_resources.sql`、`lib/actions/resource.ts`、`app/(dashboard)/resources/page.tsx`
- 技术要求：`tags` GIN 索引、分类/标签/关键词过滤、下载计数
- 完成标准：视 Phase 4 剩余时间决定并入 MVP 发布或推迟至 Iteration 阶段

### 验收标准
- 课程、课件、文件中心三个 P0 子模块均可独立通过验收（对照本 Phase 各 Task 完成标准）
- 所有上传文件均经过文件名消毒与类型白名单校验（07_Security.md 8.2-8.3）

### 风险点
- Vercel Serverless 函数体大小限制（50MB）与课件/文件上传上限一致，超大文件（如高清视频课件）需要提前告知用户或改用分片上传（记入 Future Roadmap）

------------------------------------------------------------------------

## Phase 5 — Community System（相册 + 照片 + 全局搜索 / 活动系统为 P1）

**目标**：交付 MVP 清单中的"相册"与"搜索"两个模块（PRD 第二十一节明确要求）；活动报名系统作为 P1，若时间允许则与相册联动（`albums.activity_id`，见 Issue #1）一并交付。

**涉及功能**：相册/照片管理（P0）；全局搜索（P0，PRD 第十四节）；活动创建/报名/签到（P1）

**依赖文档**：02_Database.md 2.8-2.11 节、02_Database_Review.md Issue #1、03_API.md 第 8 章、00_PRD.md 第十四节（搜索）

### 开发任务列表

**Task-032　创建 albums / photos 表 migration + RLS**
- 前置条件：Phase 0
- 涉及文件：`supabase/migrations/xxx_create_albums_photos.sql`
- 技术要求：`albums.activity_id` 可空外键（Issue #1 已在 Phase 0 数据模型中预留，此处仅需确认字段存在）
- 完成标准：`db reset` 无误

**Task-033　实现相册创建 + 照片批量上传**
- 前置条件：Task-032
- 涉及文件：`lib/actions/album.ts`、`components/features/album/photo-uploader.tsx`
- 技术要求：落地 03_API.md 8.3-8.4 节；Storage bucket `photos`，单次≤10张，单张≤10MB；缩略图生成
- 完成标准：批量上传的照片正确关联到相册，`photo_count` 冗余计数同步更新

**Task-034　实现相册列表 + 相册详情（照片墙）**
- 前置条件：Task-033
- 涉及文件：`app/(dashboard)/albums/page.tsx`、`app/(dashboard)/albums/[id]/page.tsx`
- 技术要求：仅展示 `is_published = true` 的相册（普通学生视角）
- 完成标准：照片按 `sort_order` 展示，封面图正确取自首张照片

**Task-035（P1）　创建 activities / activity_members 表 + 活动 CRUD**
- 前置条件：Task-032
- 涉及文件：`supabase/migrations/xxx_create_activities.sql`、`lib/actions/activity.ts`
- 技术要求：`status` 状态机（draft/open/ongoing/ended/cancelled）；`activity_members` 唯一约束防重复报名
- 完成标准：班委可创建活动并发布，学生可报名/取消报名

**Task-036（P1）　实现相册与活动联动**
- 前置条件：Task-034、Task-035
- 涉及文件：`components/features/album/album-form.tsx`（增加关联活动选择器）、活动详情页展示关联相册
- 技术要求：落地 Issue #1 修复方案，"运动会活动"与"运动会相册"在 UI 上互相可达
- 完成标准：活动详情页可直接跳转至关联相册

**Task-037　实现全局搜索 Server Action**
- 目标：落地 PRD 第十四节"顶部统一搜索"，覆盖已在 V1 上线的模块
- 前置条件：Task-021（通知）、Task-027（课程）、Task-030（文件）、Task-024（成员）、Task-034（相册）均已完成
- 涉及文件：`lib/actions/search.ts`、`lib/validations/search.ts`
- 技术要求：跨 `notices`/`courses`/`files`/`students`/`albums` 多表查询，PostgreSQL Full Text Search（见 01_Architecture.md 第 12 章）；结果按类型分组返回；应用层过滤 `deleted_at IS NULL` 与已发布状态
- 完成标准：输入关键词可同时命中通知标题与课程名称，结果分类正确
- **范围说明**：PRD 第十四节列出的搜索范围含"活动"，但活动模块为 P1；本 Task V1 阶段搜索范围为 通知/课程/文件/成员/相册，"活动""学习资源"待对应模块上线后在 Iteration 阶段追加进搜索范围

**Task-038　实现顶部搜索 UI + 结果分类展示页**
- 目标：落地 01_Architecture.md 第 9 章 Navbar 搜索入口 + PRD 第十四节"搜索结果分类展示"
- 前置条件：Task-037
- 涉及文件：`components/layout/top-bar.tsx`（搜索入口）、`app/(dashboard)/search/page.tsx`
- 技术要求：搜索输入防抖（debounce）；结果页按"通知/课程/文件/成员/相册"分区展示，支持点击跳转对应详情
- 完成标准：在 TopBar 输入关键词可跳转至 `/search?q=xxx` 并正确展示分类结果

### 验收标准
- 相册/照片模块与全局搜索模块（均为 P0）可独立验收发布
- 搜索至少覆盖通知、课程、文件、成员四类内容，且未发布/软删除内容不出现在结果中
- 活动模块（P1）若未完成，不阻塞本 Phase 整体验收，但需在 Release Plan 中明确标注延期

### 风险点
- 照片上传涉及缩略图生成，若前端压缩逻辑未落地，大量原图会显著增加 Storage 用量，需在 Task-033 中明确压缩策略
- Supabase 托管的 PostgreSQL 默认未对各表建立 `tsvector` 全文索引列，Task-037 需在对应 migration 中补充 `GIN` 索引，否则搜索性能会随数据量增长而下降（40 人班级规模下风险较低，但仍应规范实现）

------------------------------------------------------------------------

## Phase 6 — Admin System

**目标**：交付 MVP 清单中的"后台"模块，覆盖学生账号管理、批量导入、密码重置、角色管理。

**涉及功能**：学生列表管理、批量导入学号、管理员重置密码、角色调整（仅 admin）、软删除记录的回收站视图

**依赖文档**：02_Database.md 2.2 节、03_API.md 2.6 节、07_Security.md 第 10 章

### 开发任务列表

**Task-039　实现 lib/supabase/admin.ts 使用规范审查**
- 目标：确保 Phase 1 的 admin client 封装未被误用（复核 Task-010）
- 前置条件：Phase 1
- 涉及文件：`lib/supabase/admin.ts`、`lib/actions/admin.ts`
- 技术要求：`admin.ts` 仅在 `lib/actions/admin.ts` 中引用，人工 + 静态分析双重确认
- 完成标准：`grep -r "SERVICE_ROLE_KEY"` 仅命中 `lib/supabase/admin.ts` 与环境变量声明处

**Task-040　实现管理员重置密码 Action**
- 目标：落地 03_API.md 2.6 节
- 前置条件：Task-039
- 涉及文件：`lib/actions/admin.ts`（`adminResetPassword`）
- 技术要求：`is_admin()` 权限检查；重置后 `password_changed_at = NULL`
- 完成标准：非 admin 调用返回 `PERMISSION_DENIED`；admin 重置后目标学生下次登录被强制改密

**Task-041　实现批量导入学生 Action + UI**
- 目标：支撑管理员"统一设置初始密码"的 PRD 需求
- 前置条件：Task-040
- 涉及文件：`lib/actions/admin.ts`（`importStudents`）、`components/features/admin/import-dialog.tsx`
- 技术要求：CSV/表格解析（学号/姓名）；调用 Supabase Admin API 批量创建 `auth.users`，初始密码规则遵循 07_Security.md 3.2 节（`{学号}@Njue`）
- 完成标准：导入 40 条测试数据后，`students` 表行数与 `auth.users` 一致

**Task-042　实现学生管理表格（列表/禁用/角色调整）**
- 前置条件：Task-041
- 涉及文件：`app/(dashboard)/admin/students/page.tsx`、`components/features/admin/student-table.tsx`
- 技术要求：shadcn/ui Table；角色调整仅 admin 可操作，操作前二次确认弹窗
- 完成标准：admin 可禁用/启用学生账号（`is_active`），可调整角色（`role_id`）

**Task-043　实现内容回收站（软删除记录查看/恢复）**
- 目标：落地 02_Database_Review.md Issue #4 混合方案中"管理后台可查看已删除记录"
- 前置条件：Task-042
- 涉及文件：`app/(dashboard)/admin/trash/page.tsx`
- 技术要求：查询时不过滤 `deleted_at`；提供"恢复"操作（`deleted_at = NULL`）
- 完成标准：软删除的通知/课件/资源可在回收站中查看并恢复

### 验收标准
- 管理员可完成"批量导入 → 首次登录强制改密 → 日常内容管理 → 密码重置"完整闭环
- 非 admin 用户访问 `/admin` 路由被拒绝（Middleware + RLS 双重验证）

### 风险点
- 批量导入依赖 Supabase Admin API 的速率限制，40 人规模一次性导入通常无碍，但需做好导入失败重试与幂等处理（避免重复导入产生重复 `auth.users`）

------------------------------------------------------------------------

## Phase 7 — Optimization

**目标**：在功能闭环基础上进行性能、无障碍、移动端体验、监控与审计的系统性优化，属于 Iteration/Enhancement 阶段收尾。

**涉及功能**：性能优化、Lighthouse 达标、监控告警接入、审计日志（可选）、无障碍（a11y）复查

**依赖文档**：04_Design_System.md、06_Deployment.md 第 10 章、07_Security.md 10.3 节（审计日志）

### 开发任务列表

**Task-044　性能审计与图片优化**
- 涉及文件：全项目图片资源、`next.config.ts`
- 技术要求：WebP 格式、`next/image`、ISR 缓存策略复查
- 完成标准：Lighthouse Performance ≥ 90（移动端）

**Task-045　无障碍（a11y）复查**
- 涉及文件：全部交互组件
- 技术要求：键盘可达性、`aria-*` 标签、颜色对比度 ≥ WCAG AA（04_Design_System.md 8.1 节已要求按钮对比度达标，此处扩展到全站）
- 完成标准：axe-core 自动化扫描无 Critical 级问题

**Task-046　接入监控与告警**
- 涉及文件：Vercel Analytics 配置、Supabase Dashboard 告警规则
- 技术要求：落地 06_Deployment.md 10.2 节
- 完成标准：部署失败/错误率超阈值时可收到通知

**Task-047（可选/P2）　实现审计日志表**
- 涉及文件：`supabase/migrations/xxx_create_audit_logs.sql`、关键 Admin Action 埋点
- 技术要求：落地 07_Security.md 10.3 节 `audit_logs` 表设计
- 完成标准：admin 的角色变更、密码重置等敏感操作均产生审计记录

### 验收标准
- 核心页面（Dashboard、通知列表、课程列表）性能与无障碍指标达标
- 监控告警在演练中（人为制造一次部署失败）可正确触发

### 风险点
- 性能优化可能与已定稿的 Design System 视觉规格产生冲突（如图片懒加载导致的布局抖动），需在不违反 04_Design_System.md 前提下优化

------------------------------------------------------------------------

## Phase 8 — Production Launch

**目标**：按照 06_Deployment.md 第 15 章检查清单完成生产环境上线。

**涉及功能**：无新功能，聚焦部署与安全自测

**依赖文档**：06_Deployment.md 全文（尤其第 5、13、15 章）、07_Security.md 全文

### 开发任务列表

**Task-048　创建 Supabase Production 项目并推送全部 migration**
- 涉及文件：`supabase/migrations/*`
- 技术要求：落地 06_Deployment.md 5.1-5.2 节；migration 先在 Staging 验证
- 完成标准：Production 数据库表结构与 Staging 完全一致

**Task-049　配置 Production Storage 桶与权限**
- 技术要求：落地 06_Deployment.md 5.4 节六个 bucket 及 MIME/大小限制
- 完成标准：非认证用户无法上传任何 bucket

**Task-050　配置 Production 环境变量与自定义域名**
- 技术要求：落地 06_Deployment.md 第 4、8 章
- 完成标准：HTTPS 强制生效，`SERVICE_ROLE_KEY` 仅存在于 Vercel Production 环境变量

**Task-051　执行安全自测清单**
- 技术要求：落地 06_Deployment.md 13.2 节三项自测脚本（未登录访问、越权操作、RLS 验证）
- 完成标准：三项自测全部返回预期的"拒绝"结果

**Task-052　执行首次上线功能验证清单**
- 技术要求：落地 06_Deployment.md 15.1 节阶段 4 全部勾选项
- 完成标准：管理员账号可登录、学生批量导入成功、登录/改密/通知/课程/文件/相册/后台全部功能验证通过，移动端（iOS Safari + Android Chrome）验证通过

### 验收标准
- 06_Deployment.md 15.1 节五个阶段的全部检查项均已勾选完成
- 备份策略（06_Deployment.md 第 9 章）已配置并完成一次恢复演练

### 风险点
- 生产环境首次上线若发现 Staging 未覆盖到的边界场景（如真实学号数据格式异常），需预留 1-2 天缓冲期用于紧急修复（走 06_Deployment.md 11.3 节 Hotfix 流程）

------------------------------------------------------------------------

4. Task 设计规范

为保证 Claude Code 可以逐个、独立、可验收地执行任务，本文档及后续所有拆解任务均遵循统一格式：

    Task-XXX　任务名称

    目标：      一句话说明该任务要解决的问题
    前置条件：  必须已完成的 Task 编号或已就绪的资源
    涉及文件：  会被新建或修改的文件/目录列表
    技术要求：  关键实现约束（引用具体设计文档章节）
    完成标准：  可客观验证的通过条件（命令、界面表现、返回值等）

**示例**：

    Task-001　初始化 Next.js 15 项目

    目标：      创建项目基础结构
    前置条件：  无
    涉及文件：  package.json / app/ / components/
    技术要求：  Next.js 15 App Router，TypeScript strict 模式
    完成标准：  npm run dev 成功启动

本规范贯穿第 3 章全部 Task-001 ~ Task-052，Claude Code 在执行任意 Task 前应先确认"前置条件"已满足，执行后按第 7 章"Claude Code 执行策略"输出结果。

------------------------------------------------------------------------

5. MVP 范围定义

5.1 第一版（V1 / MVP）必须包含

  模块       范围
  ---------- --------------------------------------------------------------
  登录       学号 + 密码登录、首次登录强制改密、管理员重置密码
  Dashboard  AppShell 容器 + 首页信息聚合卡片（不含 DDL/考试倒计时，见第 0 章）
  通知       发布/编辑/删除（软删除）、列表/详情、分类与置顶
  课程       课程 CRUD、课件上传/下载
  文件       通用文件中心（文件夹浏览、上传、下载）
  成员       班级成员列表、个人资料查看与编辑
  相册       相册创建、照片批量上传、照片墙浏览
  搜索       跨通知/课程/文件/成员/相册的全局搜索、结果分类展示
  后台       学生管理、批量导入、密码重置、角色调整、回收站

以上 9 项对应 PRD 第二十一节"第一期 MVP"原文的全部勾选项。

5.2 延期功能（不在 V1 范围）

  功能                延期原因                                        去向
  ------------------- ------------------------------------------------ --------
  活动报名 / 签到      PRD 第二十一节 MVP 清单未包含，且第二十二节明确列为 V2   Iteration（Phase 5 P1，视进度可能提前）
  学习资源库           PRD 第二十一节 MVP 清单未包含                    Iteration（Phase 4 P1）
  班费公示             PRD 第二十二节 V2 功能，目前无对应数据表          Iteration（V2，需先设计 Schema）
  课程评价             PRD 第二十二节 V2 功能，目前无对应数据表          Iteration（V2，需先设计 Schema）
  消息通知（站内推送）  PRD 第二十二节 V2 功能                           Iteration（V2，可结合 Realtime）
  AI 课程总结          PRD 第二十二节 V2 功能                           Iteration（V2，`knowledge_chunks` 待建）
  Dashboard DDL/考试倒计时 现有数据库无作业/考试 Schema（第 0 章记录的缺口） 待产品/数据库补充设计后排期
  Dark Mode            04_Design_System.md 标注"V2 实现"                Iteration
  Supabase Realtime    05_Coding_Standard.md 标注"V2 实现"              Iteration
  审计日志             07_Security.md 标注"建议 V2"                     Enhancement
  病毒扫描              07_Security.md 8.5 节标注"V2 扩展"              Enhancement
  AI 学习助手 / AI 智能搜索 PRD 第二十二节 V3 功能                       Enhancement（V3）
  多班级 / 多学院支持 / 校友系统 / 毕业纪念册 PRD 第二十二节 V3 功能      Enhancement（V3）

------------------------------------------------------------------------

6. 开发优先级

  优先级   模块/功能
  -------- ----------------------------------------------------------------------
  P0       登录与权限骨架（Phase 1）、Dashboard 容器（Phase 2）、通知（Phase 3）
  P0       课程/课件（Phase 4）、文件中心（Phase 4）、成员（Phase 3）
  P0       相册/照片（Phase 5）、全局搜索（Phase 5）、后台管理基础功能（Phase 6）
  P1       活动报名与签到（Phase 5）、学习资源库（Phase 4）
  P1       后台回收站、性能优化、无障碍复查（Phase 7）
  P2       班费公示、课程评价、消息通知、AI 课程总结（V2）
  P2       审计日志、监控告警细化、Dark Mode、Realtime 推送
  P2       AI 学习助手、AI 智能搜索、pgvector 知识库、多班级/多学院/校友系统/毕业纪念册（V3，Future）

P0 是 MVP 上线的硬性门槛，任何 P0 任务未完成不得进入 Phase 8。P1 决定 Beta 版本的完整度。P2 属于 Future Roadmap，不纳入本次开发周期的排期承诺。

------------------------------------------------------------------------

7. Claude Code 执行策略

7.1 单任务执行原则（对齐 01_Architecture.md 第 16 章）

**Claude Code 一次只执行一个 Task**，严禁跨 Task 并行修改代码，即使两个 Task 看起来相关。

修改代码前必须先检查已有结构；执行过程中严禁：

- 重构整个项目
- 删除已有功能
- 修改无关文件（超出该 Task"涉及文件"列表范围的文件不得改动）

7.2 每个 Task 开始前

1. 重新读取该 Task"涉及文件"列表中已存在的文件（避免基于过期上下文修改）
2. 重新读取该 Task"技术要求"中引用的设计文档章节（如 `03_API.md` 第 4 章），确认实现细节未遗漏
3. 确认"前置条件"中列出的 Task 均已验收通过

7.3 每个 Task 完成后，必须按以下结构输出

    ## Task-XXX 完成报告

    ### 修改文件
    - path/to/file.ts（说明改动点）

    ### 新增文件
    - path/to/new-file.ts（说明用途）

    ### 修改原因
    - 简述为何需要这些改动（对应本 Task 的"目标"）

    ### 测试结果
    - [ ] npm run typecheck 通过
    - [ ] npm run lint 通过
    - [ ] 本任务"完成标准"逐项验证结果

    ### 风险 / 待办
    - 说明任何超出本 Task 范围、需要后续 Task 处理的事项
    - 说明任何与设计文档存在冲突、需要人工确认的事项

7.4 中断与恢复

若某 Task 因缺少信息（如 PRD/Architecture 文档未提供的细节）无法继续，Claude Code 应停止并在报告中明确列出所需信息，不得凭空假设关键业务规则（如权限边界、字段含义）后继续执行。

------------------------------------------------------------------------

8. Testing Strategy

8.1 三层测试体系

  层级              工具建议                          覆盖范围
  ----------------- ---------------------------------- --------------------------------------------
  Unit Test         Vitest / Jest                      `lib/actions/*`、`lib/utils.ts`、Zod Schema
  Integration Test  Vitest + Supabase 本地实例          Server Action ↔ 数据库 ↔ RLS 策略联动
  E2E Test          Playwright                         登录 → 业务操作 → 登出 完整用户旅程

8.2 各 Phase 测试重点

  Phase          Unit                          Integration                       E2E
  -------------- ----------------------------- ---------------------------------- ------------------------------
  Phase 1        密码/学号 Zod 校验规则         RLS：学生无法修改他人 role_id      登录 → 首次改密 → 进入 Dashboard
  Phase 3        通知 Zod Schema                RLS：草稿仅班委/admin 可见         发布通知 → 学生端不可见草稿
  Phase 4        文件名消毒函数                 Storage 权限：非认证用户上传被拒   上传课件 → 下载课件
  Phase 5        照片元数据校验                 相册-活动关联查询正确性            创建相册 → 上传照片 → 浏览
  Phase 6        导入 CSV 解析                  批量导入幂等性                     导入学生 → 首次登录 → 强制改密
  Phase 7        —                              —                                  Lighthouse / axe-core 自动化扫描
  Phase 8        —                              Production 与 Staging 数据结构比对 完整安全自测清单（06_Deployment 13.2）

8.3 测试门禁

- 每个 Task 完成标准中若包含"测试结果"，必须实际执行并附结果，不得仅描述预期
- Phase 3 起，凡涉及权限的 Server Action，Integration Test **必须**覆盖"越权调用被拒绝"场景，这是 07_Security.md 纵深防御第 3 层的可验证性要求

------------------------------------------------------------------------

9. Release Plan

  版本         对应 Phase                     目标用户                受众规模        发布渠道
  ------------ ------------------------------ ------------------------ --------------- ------------------------
  **Alpha**    Phase 0 - Phase 3 完成后        开发者本人 + 1-2 名班委  < 5 人          Vercel Preview（内部链接）
  **Beta**     Phase 4 - Phase 6 完成后        全班 40 人志愿测试       ~40 人          Vercel Preview / Staging Supabase，收集反馈迭代
  **Production** Phase 7 - Phase 8 完成后      全班正式使用             ~40 人          自定义域名 / Production Supabase

9.1 各阶段验收方式

- **Alpha**：内部走查，对照本文档 Phase 0-3 的验收标准逐项确认，重点验证登录与通知全链路无阻塞性 Bug
- **Beta**：真实学生数据小规模导入（可先导入班委组），收集移动端使用反馈，作为 Phase 7 优化输入
- **Production**：完成 06_Deployment.md 15.1 节全部检查项后正式切换域名，发布公告通知全班

------------------------------------------------------------------------

10. Future Roadmap（V2 / V3）

以下版本规划直接依据 `00_PRD.md` 第二十二节"未来版本"原文整理，并标注每项功能当前的技术预留情况（是否已有数据库 Schema 或架构方案）：

10.1 V2

  功能               PRD 原文位置   技术预留情况
  ------------------ -------------- --------------------------------------------------------------------
  活动报名            第二十二节     `activities` / `activity_members` 表已设计（02_Database.md 2.8-2.9 节），Phase 5 已作为 P1 排期，若延期则顺延至 V2
  在线签到            第二十二节     `activity_members.status` 已含 `attended`/`absent` 枚举，与活动报名共用同一表，实现成本低
  班费公示            第二十二节     **无对应 Schema**，需在 V2 启动前新增表（如 `class_funds` 收支记录）并设计权限（仅 admin 录入、全员可查看）
  课程评价            第二十二节     **无对应 Schema**，需在 V2 启动前设计 `course_reviews` 表（评分/评论/关联 `courses`/`students`）及是否匿名的产品决策
  AI 课程总结         第二十二节     需新增知识库表（存储课程文本分片 + 向量，供 RAG 使用），当前 02_Database.md 未设计，V2 启动前需先做数据库设计评审
  消息通知（站内/推送） 第二十二节     可基于 Supabase Realtime（05_Coding_Standard.md 9.1 节已列为"V2 实现"）+ 现有 `notices`/`activity_members` 表变更事件触发，无需大改 Schema

10.2 V3

  功能               PRD 原文位置   技术预留情况
  ------------------ -------------- --------------------------------------------------------------------
  AI 学习助手         第二十二节     需要知识库 + 会话历史表（`ai_chat_history` 等），依赖 V2 的 AI 课程总结先落地知识库基础设施
  AI 智能搜索         第二十二节     基于知识库做语义/向量检索，需启用 PostgreSQL `pgvector` 扩展，扩展 Phase 5 已实现的关键词全文搜索（Task-037/038）
  学院扩展            第二十二节     架构层面待设计（需要新增院系/角色维度），当前 `roles` 表的三级角色模型需评估是否要扩展 `department_admin`/`teacher` 等角色
  多班级支持          第二十二节     需要新增 `classes` 表 + 各业务表补充 `class_id` 外键，并同步调整全部 RLS 策略（工作量较大，需专项设计文档）
  多学院支持          第二十二节     依赖"多班级支持"先落地，再叠加院系维度
  校友系统            第二十二节     **无对应 Schema**，需先明确校友与在校生的账号/权限区分方案
  毕业纪念册           第二十二节     可复用现有 `albums` + `photos` 结构（`albums.activity_id` 已支持按活动/主题归类），改动成本较低

10.3 说明

- V2/V3 均**不纳入本次（V1）开发周期的排期承诺**，仅作为路线图参考，实际启动时机由产品侧根据 V1 上线后的使用反馈决定。
- 表中"无对应 Schema"的功能（班费公示、课程评价、AI 课程总结、校友系统）在启动对应版本开发前，需先补充一份数据库设计评审（参照 `02_Database_Review.md` 的评审格式），避免边设计边开发导致的破坏性 migration。
- 若 V2 启动时活动系统（Phase 5 P1）与学习资源库（Phase 4 P1）仍未在 V1 中完成，应作为 V2 的首批任务优先收尾，再叠加班费公示/课程评价等全新模块。

------------------------------------------------------------------------

审核人：Claude（Technical Project Manager / Senior Full Stack Engineer / Agile Development Lead）

下一步：待用户对第 0 章记录的一处 PRD 内部矛盾（活动系统是否延期至 V2）与 Dashboard DDL/考试倒计时的数据缺口给出确认或澄清后，由 Claude Code 从 **Task-001** 开始逐一执行。
