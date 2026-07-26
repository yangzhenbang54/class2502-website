# Class2502 — 数字班级平台

南京财经大学梅西学院 · 金融工程 2502 班 · 数字班级平台

## 技术栈

| 类别 | 技术 |
|------|------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS + shadcn/ui |
| UI Components | shadcn/ui (Radix UI primitives) |
| Animation | Framer Motion |
| Icons | Lucide React |
| Forms | React Hook Form + Zod |
| Backend | Supabase (PostgreSQL + Auth + Storage) |
| Deployment | Vercel |
| Package Manager | pnpm |

## 开发命令

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 类型检查
pnpm typecheck

# ESLint 检查
pnpm lint

# 全部检查
pnpm check

# 构建
pnpm build

# 启动生产服务器
pnpm start
```

## 项目结构

```
src/
├── app/              # Next.js App Router (路由 + 页面)
├── components/
│   ├── ui/           # shadcn/ui 基础组件
│   ├── layout/       # 布局组件 (Sidebar, TopBar, AppShell)
│   ├── common/       # 通用组件 (EmptyState, Skeleton)
│   └── features/     # 业务功能组件
├── lib/
│   ├── actions/      # Server Actions
│   ├── supabase/     # Supabase Client 封装
│   └── validations/  # Zod Schema
├── hooks/            # 自定义 Hooks
└── types/            # TypeScript 类型定义
```

## 设计文档

完整设计文档位于 `docs/` 目录：

- `00_PRD.md` — 产品需求文档
- `01_Architecture.md` — 系统架构
- `02_Database.md` — 数据库设计
- `03_API.md` — API 设计
- `04_Design_System.md` — UI 设计规范
- `05_Coding_Standard.md` — 开发规范
- `06_Deployment.md` — 部署方案
- `07_Security.md` — 安全设计
- `08_Development_Roadmap.md` — 开发路线图

## 环境变量

复制 `.env.example` 为 `.env.local` 并填写实际值：

```bash
cp .env.example .env.local
```
