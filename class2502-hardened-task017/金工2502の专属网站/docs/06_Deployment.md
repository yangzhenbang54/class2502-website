# 06 — Deployment

> 版本：v1.0
> 最后更新：2026-07-25
> 架构：Vercel + Supabase + GitHub

---

## 1. Deployment Architecture

### 1.1 整体架构图

```
                              Internet
                                 │
                                 ▼
                    ┌──────────────────────┐
                    │   Vercel CDN (Edge)   │
                    │   - Static assets     │
                    │   - ISR cache         │
                    │   - SSL termination   │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │  Next.js 15 Server    │
                    │  (Vercel Serverless)  │
                    │                       │
                    │  Server Components ───┼──── Supabase Client (anon key)
                    │  Server Actions    ───┼──── Supabase Client (anon key)
                    │  Route Handlers    ───┼──── Supabase Client (anon key)
                    │  Admin Actions     ───┼──── Supabase Admin Client (service_role)
                    └──────────────────────┘
                               │
                    ┌──────────┴───────────┐
                    │                      │
                    ▼                      ▼
          ┌──────────────┐      ┌──────────────────┐
          │   Supabase    │      │  Supabase Storage │
          │   PostgreSQL  │      │  - avatars        │
          │   + RLS       │      │  - course-files   │
          │   + Auth      │      │  - resources      │
          │   + Realtime  │      │  - photos         │
          └──────────────┘      │  - files          │
                                │  - activity-covers│
                                └──────────────────┘
```

### 1.2 请求路径

| 请求类型 | 路径 |
|----------|------|
| 页面首次加载 | CDN → Vercel Serverless → Server Component → Supabase |
| 页面静态资源 (JS/CSS) | CDN 直接返回 |
| 表单提交 | Browser → Vercel Serverless (Server Action) → Supabase |
| 文件上传 | Browser → Vercel Serverless (Server Action) → Supabase Storage |
| 文件下载 | Browser → Vercel Serverless (Route Handler) → Supabase Storage → Stream |
| 图片加载 | CDN / Supabase Storage public URL |
| ISR 缓存刷新 | Vercel 自动（revalidatePath / revalidateTag） |

### 1.3 服务边界

| 服务 | 责任 | 不负责 |
|------|------|--------|
| **Vercel** | 托管 Next.js、CDN、SSL、Serverless 执行 | 数据库、文件存储、认证 |
| **Supabase** | PostgreSQL、Auth、Storage、RLS、Realtime | 前端渲染、路由 |
| **GitHub** | 代码版本管理、CI 触发 | 运行时 |

---

## 2. Environment Strategy

### 2.1 三环境体系

```
Development               Preview                  Production
(localhost:3000)          (*.vercel.app)           (class2502.xxx)
      │                        │                        │
      ▼                        ▼                        ▼
Supabase Local          Supabase Staging         Supabase Production
(Docker / CLI)          (separate project)       (main project)
```

| 维度 | Development | Preview | Production |
|------|-------------|---------|------------|
| **代码来源** | 本地 `localhost` | GitHub PR / Branch | GitHub `main` |
| **数据库** | 本地 Supabase CLI | Supabase Staging Project | Supabase Production Project |
| **数据特点** | Mock / Seed 数据 | 测试数据，可随时重置 | 真实班级数据，不可丢失 |
| **Auth** | `localhost` 回调 | Staging 回调 URL | 生产回调 URL |
| **Storage** | 本地 MinIO 模拟 | Staging buckets | Production buckets |
| **域名** | `localhost:3000` | `<branch>.vercel.app` | 自定义域名 |
| **环境变量** | `.env.local` | Vercel Preview Env | Vercel Production Env |
| **谁能访问** | 开发者 | 开发者 + 测试用户 | 全班学生 |

### 2.2 数据库隔离策略

```
❌ 不要：三个环境共用一个 Supabase Project
✅ 必须：Development / Staging / Production 各自独立 Supabase Project

理由：
- 开发环境的 migration 失败不影响生产
- Staging 可以作为"演练环境"跑 migration
- 避免开发数据污染生产数据库
```

### 2.3 环境变量管理

| 层级 | 存储位置 | 示例 |
|------|----------|------|
| 开发 | `.env.local`（不提交 Git） | 本地 Supabase 凭据 |
| 团队共享 | `.env.example`（提交 Git） | 变量名模板 |
| Preview | Vercel Dashboard → Environment Variables | Staging Supabase 凭据 |
| Production | Vercel Dashboard → Environment Variables | Production Supabase 凭据 |

**规则：**
- `.env.local` 在 `.gitignore` 中
- `.env.example` 包含所有变量名，值留空或填说明
- Vercel 环境变量按 Environment 分别设置
- `SUPABASE_SERVICE_ROLE_KEY` 仅 Production 管理员持有

---

## 3. Vercel Deployment

### 3.1 项目创建

```
1. 访问 vercel.com
2. "New Project"
3. 导入 GitHub 仓库
4. 配置：
   - Framework: Next.js
   - Root Directory: ./
   - Build Command: next build (默认)
   - Output Directory: .next (默认)
   - Install Command: npm install (默认)
```

### 3.2 GitHub 连接

```
GitHub Repo (class2502)
      │
      │ 自动连接
      ▼
Vercel Project
      │
      ├── Production Branch: main
      │   → 自动部署到 class2502.vercel.app (or custom domain)
      │
      └── Preview Branches: *
          → 每个 PR 自动生成 <branch>.vercel.app
```

### 3.3 Build 配置

```json
// vercel.json (可选，默认行为通常已足够)
{
  "buildCommand": "next build",
  "installCommand": "npm install",
  "framework": "nextjs"
}
```

### 3.4 自动部署流程

```
GitHub: Push to main
      │
      ▼
Vercel: 检测到 main 分支变更
      │
      ▼
Step 1: Clone + Install dependencies
      │
      ▼
Step 2: Build (next build)
      │   - 类型检查
      │   - 静态页面生成
      │   - SSR/ISR 页面编译
      │
      ▼
Step 3: Deploy
      │   - 部署到 Vercel Edge Network
      │   - 旧版本保持在线（无缝切换）
      │
      ▼
Step 4: 验证
      │   - 健康检查
      │   - 如果失败 → 自动回滚到上一个成功的部署
      │
      ▼
用户访问新版本
```

### 3.5 预览部署

```
GitHub: 创建 Pull Request
      │
      ▼
Vercel: 自动创建 Preview Deployment
      │
      ▼
PR 评论区出现 Preview URL 链接
      │
      ▼
点击链接查看效果、验证功能
      │
      ▼
Merge PR → Preview 自动销毁 → Production 自动部署
```

---

## 4. Environment Variables

### 4.1 完整变量清单

| 变量名 | 来源 | 暴露给浏览器？ | 说明 |
|--------|------|:---:|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API | ✅ | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API | ✅ | 匿名密钥（受 RLS 限制） |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API | ❌ | 服务角色密钥（绕过 RLS） |
| `NEXT_PUBLIC_SITE_URL` | Vercel 自动 | ✅ | 生产域名 URL |
| `NEXT_PUBLIC_AUTH_DOMAIN` | 自定义 | ✅ | `@class2502.njue.edu.cn`（学号邮箱域名） |

### 4.2 变量说明

| 变量 | 安全性 | 风险 |
|------|--------|------|
| `ANON_KEY` | 可公开 | 无。所有请求经过 RLS 过滤 |
| `SERVICE_ROLE_KEY` | **绝密** | ⚠️ 绕过 RLS，拥有数据库全部权限。仅 `lib/actions/admin.ts` 使用 |

### 4.3 Vercel 环境变量配置

```
Vercel Dashboard
  → Settings
    → Environment Variables

Production:
  NEXT_PUBLIC_SUPABASE_URL       = https://xxxxxxxxxxxx.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY  = eyJ...
  SUPABASE_SERVICE_ROLE_KEY      = eyJ...  ← 🔒 仅 Production
  NEXT_PUBLIC_AUTH_DOMAIN        = @class2502.njue.edu.cn

Preview (自动继承，可覆盖):
  NEXT_PUBLIC_SUPABASE_URL       = https://yyyyyyyyyyyy.supabase.co  (Staging)
  NEXT_PUBLIC_SUPABASE_ANON_KEY  = eyJ...  (Staging key)
  SUPABASE_SERVICE_ROLE_KEY      = eyJ...  (Staging key)
  NEXT_PUBLIC_AUTH_DOMAIN        = @staging.class2502.njue.edu.cn
```

### 4.4 本地开发 `.env.local`

```bash
# .env.local（不提交 Git）
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...  # 本地 Supabase CLI 生成
SUPABASE_SERVICE_ROLE_KEY=eyJ...      # 本地 Supabase CLI 生成
NEXT_PUBLIC_AUTH_DOMAIN=@class2502.njue.edu.cn
```

---

## 5. Supabase Production Setup

### 5.1 项目创建

```
1. 访问 supabase.com
2. "New Project"
3. 配置：
   - Organization: 个人/团队
   - Name: class2502-prod
   - Database Password: 生成强密码 → 保存到密码管理器
   - Region: ap-southeast-1 (新加坡) 或 ap-northeast-1 (东京)
     原因：离中国最近的 Supabase 可用区域
   - Pricing: Free (初期) → Pro (需要时升级)
4. 等待数据库启动（约 2 分钟）
```

### 5.2 Database Migration 部署

```bash
# 本地开发环境
# 1. 生成 migration
npx supabase migration new create_notices_table

# 2. 编写 migration SQL
# 编辑 supabase/migrations/20260725XXXXXX_create_notices_table.sql

# 3. 推送到本地开发数据库（测试）
npx supabase db reset    # 重置到最新 migration
# 或
npx supabase db push     # 增量推送

# 4. 推送到远程
npx supabase link --project-ref <production-ref>
npx supabase db push     # 推送到 Production
```

**重要规则：**
- 数据库密码妥善保管（Vercel 生产环境变量中也需要）
- 先在 Staging 执行 migration → 验证通过 → 再推 Production
- 每次 migration 前备份数据库（Supabase Dashboard → Database → Backups）

### 5.3 RLS 部署

```
Migration 中包含 RLS Policy SQL
      │
      ▼
push 到 Production 时 RLS 自动生效
      │
      ▼
验证：Supabase Dashboard → SQL Editor:
  SELECT * FROM notices;  -- 未登录 → 应返回 0 行
  -- 或通过 API 测试
```

### 5.4 Storage Bucket 配置

登录 Supabase Dashboard → Storage → New Bucket：

| Bucket Name | Public | Allowed MIME Types | File Size Limit |
|-------------|--------|---------------------|:--:|
| `avatars` | ✅ | `image/jpeg`, `image/png`, `image/webp` | 2MB |
| `course-files` | ✅ | `application/pdf`, `application/vnd.ms-*`, `application/zip`, ... | 50MB |
| `resources` | ✅ | 全部 | 50MB |
| `photos` | ✅ | `image/jpeg`, `image/png`, `image/webp`, `image/heic` | 10MB |
| `files` | ✅ | 全部 | 50MB |
| `activity-covers` | ✅ | `image/jpeg`, `image/png`, `image/webp` | 5MB |

**Storage 安全规则：**

```sql
-- 读：公开（Public bucket）
-- 写：需要认证 + RLS

-- photos bucket 写入规则
CREATE POLICY "Authenticated users can upload photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'photos'
    AND auth.role() = 'authenticated'
  );

-- 删除限制
CREATE POLICY "Users can only delete own photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
```

### 5.5 Auth 配置

Supabase Dashboard → Authentication → Settings：

| 配置项 | 值 | 说明 |
|--------|-----|------|
| **Site URL** | `https://class2502.xxx` | 生产域名 |
| **Redirect URLs** | `https://class2502.xxx/**` | 允许的回调地址 |
| **Enable email confirmations** | ❌ 关闭 | 学生由管理员批量创建，无需验证 |
| **Minimum password length** | `8` | 与 PRD 一致 |
| **JWT expiry** | `3600` (1 hour) | 默认 |

**Email Auth Provider：** 开启（默认），不需要第三方 OAuth。

### 5.6 Email 配置

学生由管理员批量创建账号，不依赖 Supabase 发送邮件。如需密码重置邮件：

```
Supabase Dashboard → Authentication → Email Templates
  → "Reset Password"
  → 自定义模板：
    发件人：Class2502 <noreply@class2502.xxx>
    主题：重置你的 Class2502 密码
    正文：包含 {{ .ConfirmationURL }} 链接
```

---

## 6. Database Migration Strategy

### 6.1 Migration 工作流

```
1. 本地开发
   npx supabase migration new add_field_to_students
      │
      ▼
2. 编写 migration SQL
   编辑 supabase/migrations/xxx.sql
      │
      ▼
3. 本地测试
   npx supabase db reset
   检查字段是否正确添加
      │
      ▼
4. 推送到 Staging
   npx supabase link --project-ref staging-ref
   npx supabase db push
      │
      ▼
5. Staging 测试通过
   │
   ▼
6. 备份 Production 数据库
   Supabase Dashboard → Database → Backups → Create Backup
      │
      ▼
7. 推送到 Production
   npx supabase link --project-ref production-ref
   npx supabase db push
      │
      ▼
8. 验证 Production
```

### 6.2 Migration 文件规范

```
supabase/migrations/
├── 20260725000001_create_roles.sql
├── 20260725000002_create_students.sql
├── 20260725000003_create_profiles.sql
├── ...（按时间戳顺序）
└── 20260725000015_create_rls_policies.sql

规则：
- 文件名：YYYYMMDDHHMMSS_description.sql
- 每个 migration 做一件事
- 不修改已提交的 migration（新建 migration 做修改）
- 每个 migration 包含 UP（创建/修改）逻辑
```

### 6.3 回滚策略

Supabase migration 不支持自动回滚。人工回滚方案：

```sql
-- 方案 A：新建 migration 撤销更改
-- 20260725XXXXXX_rollback_xxx.sql
ALTER TABLE students DROP COLUMN IF EXISTS failed_field;

-- 方案 B：从备份恢复（紧急情况）
-- Supabase Dashboard → Database → Backups → Restore
```

---

## 7. CI/CD Pipeline

### 7.1 Pipeline 流程

```
GitHub Push / PR
      │
      ▼
┌─────────────────────────┐
│  Vercel 自动触发          │
│                          │
│  1. Install Dependencies │
│  2. Lint Check           │
│  3. Type Check           │
│  4. Build                │
│  5. Deploy Preview/Prod  │
└─────────────────────────┘
```

### 7.2 质量门禁

```json
// package.json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "check": "npm run lint && npm run typecheck"
  }
}
```

**Vercel 自动执行：** `next build`（内部包含 type check）

**建议在 `package.json` 中配置：**

```json
// prebuild 在 Vercel 构建时自动运行
{
  "scripts": {
    "prebuild": "npm run typecheck && npm run lint"
  }
}
```

### 7.3 CI 检查清单

| 检查 | 命令 | 必须通过？ |
|------|------|:---:|
| TypeScript 编译 | `tsc --noEmit` | ✅ |
| ESLint | `next lint` | ✅ |
| Build | `next build` | ✅ |
| 无 `console.log` | grep（手动） | 建议 |
| 无 `any` | grep（手动） | 建议 |
| Env 变量完整 | 检查 `.env.example` | ✅ |

---

## 8. Domain Setup

### 8.1 域名方案（推荐）

| 环境 | 域名 |
|------|------|
| Production | `class2502.njue.edu.cn`（如果学校支持子域名）或 `class2502.vercel.app` |
| Preview | `<branch>-class2502.vercel.app`（Vercel 自动） |

### 8.2 自定义域名配置（Vercel）

```
1. Vercel Dashboard → Project → Settings → Domains
2. 添加域名: class2502.xxx
3. Vercel 提供 DNS 记录配置指引：
   - CNAME: class2502.xxx → cname.vercel-dns.com
   - 或 A 记录指向 Vercel IP
4. DNS 生效后 Vercel 自动签发 SSL 证书（Let's Encrypt）
5. 强制 HTTPS 重定向（默认）
```

### 8.3 DNS 配置示例（阿里云 / Cloudflare）

```
Type    Name    Value                    TTL
CNAME   @       cname.vercel-dns.com     600
CNAME   www     cname.vercel-dns.com     600
```

---

## 9. Backup Strategy

### 9.1 数据库备份

| 方案 | 频率 | 保留 | 方式 |
|------|------|------|------|
| **Supabase 自动备份** | 每日 | 7 天（Free）/ 30 天（Pro） | 自动，Dashboard → Backups |
| **手动备份** | 每次 migration 前 | 永久 | Dashboard → Create Backup |
| **pg_dump 导出** | 每月 | 本地存储 | `npx supabase db dump --local > backup.sql` |

**备份恢复测试：** 每学期开学前做一次备份恢复演练。

### 9.2 文件备份

| 存储桶 | 备份方式 |
|--------|----------|
| `avatars` | 不需要（可重新上传） |
| `course-files` | 本地 Git LFS 或云盘同步 |
| `resources` | 本地 Git LFS 或云盘同步 |
| `photos` | Supabase 自带冗余 + 定期下载归档 |
| `files` | 本地 Git LFS 或云盘同步 |
| `activity-covers` | 不需要（可重新上传） |

### 9.3 代码备份

GitHub 本身就是备份。额外措施：

- 每学期 Tag 一个 release：`v2026-spring`、`v2026-fall`
- README 记录每次 release 的变更摘要

---

## 10. Monitoring

### 10.1 监控渠道

| 渠道 | 监控内容 | 位置 |
|------|----------|------|
| **Vercel Analytics** | 页面访问量、加载速度、Web Vitals | Vercel Dashboard → Analytics |
| **Vercel Logs** | Server Action 错误、Build 失败 | Vercel Dashboard → Logs |
| **Supabase Dashboard** | 数据库查询量、API 调用量、存储用量 | Supabase Dashboard → Reports |
| **Supabase Logs** | 数据库错误、Auth 登录失败 | Supabase Dashboard → Logs |

### 10.2 告警设置（建议 Vercel Pro）

```
Vercel → Settings → Notifications
  → 部署失败时发送 Email / Slack
  → 错误率超过阈值时告警
```

### 10.3 日常巡检清单

| 频率 | 检查项 |
|------|--------|
| 每周 | Vercel 部署状态、Supabase 磁盘用量 |
| 每月 | 数据库备份是否正常、Storage 容量 |
| 每学期 | 完整备份恢复演练、更新依赖 |

---

## 11. Update Workflow

### 11.1 标准更新流程

```
需求/问题
    │
    ▼
1. 创建 Feature Branch
   git checkout -b feat/xxx develop
    │
    ▼
2. 本地开发 + 测试
   npm run dev
   npx supabase db reset  (如果涉及数据库变更)
    │
    ▼
3. 创建 Pull Request → GitHub
    │
    ▼
4. Vercel 自动部署 Preview
    │
    ▼
5. Preview 环境验证
    │
    ▼
6. Code Review → Approve → Merge to develop
    │
    ▼
7. develop 测试通过 → Merge to main
    │
    ▼
8. Vercel 自动部署到 Production
    │
    ▼
9. 验证 Production 功能正常
```

### 11.2 数据库变更的特殊流程

```
需要修改数据库
    │
    ▼
1. 创建 migration: npx supabase migration new xxx
2. 编写 SQL
3. npx supabase db reset（本地测试）
4. Push 到 Staging 数据库（先验证）
5. 备份 Production 数据库
6. Push 到 Production 数据库
7. 代码 + migration 一起提交 PR
```

### 11.3 紧急修复流程

```
发现 Production Bug
    │
    ▼
1. git checkout -b hotfix/xxx main
2. 修复 + 本地验证
3. PR → Review → Merge to main
4. Vercel 自动部署
5. Merge main back to develop
```

---

## 12. Rollback Strategy

### 12.1 代码回滚

```
Vercel Dashboard
  → Deployments
    → 找到上一个成功的部署
      → "Promote to Production"（一键回滚）

或:
git revert <bad-commit>
git push origin main
→ Vercel 自动部署回滚后的版本
```

### 12.2 数据库回滚

```
场景 A：Migration 刚执行，还未有业务数据变更
  1. 新建 migration 撤销更改
  2. Push 到数据库

场景 B：Migration 已运行一段时间，有业务数据
  1. 评估影响范围
  2. 新建 migration 做安全回滚（不丢数据）
  3. 如果无法安全回滚 → 从备份恢复

场景 C：严重数据损坏
  1. Supabase Dashboard → Backups → Restore
  2. 选择最近的正常备份
  3. 等待恢复完成
  4. 通知用户短暂中断
```

### 12.3 文件回滚

```
Supabase Storage 没有内置版本管理。
文件覆盖后不可恢复。

预防措施：
- 删除文件使用软删除（deleted_at），不真删
- 定期归档重要文件到本地/云盘
```

---

## 13. Security Deployment Checklist

### 13.1 上线前必检

| # | 检查项 | 通过标准 |
|---|--------|----------|
| 1 | **HTTPS 强制** | 访问 HTTP → 自动 301 到 HTTPS |
| 2 | **环境变量** | `.env.local` 不在 Git；SERVICE_ROLE_KEY 不在客户端代码 |
| 3 | **RLS 已启用** | 每张表 `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` |
| 4 | **RLS Policy 完整** | 非认证用户无法读取任何数据 |
| 5 | **Storage Policy** | 非认证用户无法上传文件 |
| 6 | **Auth 配置** | Site URL 和 Redirect URLs 指向生产域名 |
| 7 | **Admin 账号** | 初始管理员已创建且密码已修改 |
| 8 | **最低权限原则** | 普通学生不能执行任何管理操作 |
| 9 | **敏感信息** | 数据库密码、SERVICE_ROLE_KEY 保存在密码管理器 |
| 10 | **Supabase 防火墙** | 不对外开放数据库直连（只通过 Supabase API） |

### 13.2 安全自测

```bash
# 1. 未登录访问 API
curl https://class2502.xxx  # → 应重定向到 /login

# 2. 普通学生尝试管理员操作
# 登录 student 账号 → 访问 /admin → 应被拒绝

# 3. 检查 RLS
# Supabase SQL Editor:
SELECT * FROM students;  -- anon 角色 → 应该返回 0 行（取决于 RLS 策略）
```

---

## 14. Cost Management

### 14.1 免费额度评估

| 服务 | 免费额度 | 本项目预估 | 是否够用 |
|------|----------|-----------|:---:|
| **Vercel** | 100GB 带宽/月, 6000 build 分钟/月 | ~5-10GB 带宽（40 人班级） | ✅ |
| **Supabase** | 500MB 数据库, 2GB 存储, 50K 月活用户 | ~50MB 数据库, ~1GB 存储, ~40 月活 | ✅ |
| **GitHub** | 无限公共仓库, 2000 CI 分钟/月 | ~200 CI 分钟/月 | ✅ |

**结论：** 班级平台（~40 人）完全在免费额度内。

### 14.2 何时需要升级

| 触发条件 | 升级方案 |
|----------|----------|
| 数据库 > 500MB | Supabase Pro ($25/月) — 8GB 数据库 |
| 文件存储 > 2GB | Supabase Pro — 100GB 存储 |
| 月活 > 50K | Supabase Pro — 100K 月活 |
| 域名需求 | Vercel 免费支持自定义域名 |
| 团队协作 | Vercel Pro ($20/月) — 更多团队成员 |

### 14.3 成本优化建议

- 图片使用 WebP 格式（体积减少 30-50%）
- Supabase Storage 设置文件大小上限
- Vercel ISR 缓存合理设置 revalidate 时间
- 定期清理旧日志和未使用的 Storage 文件

---

## 15. Deployment Checklist

### 15.1 首次上线完整清单

#### 阶段 1 — 基础设施

- [ ] GitHub 仓库创建，代码已推送
- [ ] Supabase Production Project 创建
- [ ] Vercel Project 创建，连接 GitHub
- [ ] 自定义域名配置（可选）

#### 阶段 2 — 数据库

- [ ] Migration 全部推送到 Production 数据库
- [ ] RLS Policy 全部生效
- [ ] roles 表初始数据已插入
- [ ] Storage Bucket 全部创建并配置权限
- [ ] Auth Site URL / Redirect URLs 配置

#### 阶段 3 — 环境变量

- [ ] Vercel Production 环境变量全部设置
- [ ] Vercel Preview 环境变量设置（指向 Staging Supabase）
- [ ] `.env.local` 确认在 `.gitignore`
- [ ] `.env.example` 已提交

#### 阶段 4 — 功能验证

- [ ] 管理员账号创建并可以登录
- [ ] 学生账号批量导入
- [ ] 登录测试：学号 + 密码 登录成功
- [ ] 首次登录 → 强制修改密码
- [ ] 通知发布/查看/删除
- [ ] 课程创建/课件上传/下载
- [ ] 文件上传/下载
- [ ] 相册创建/照片上传/浏览
- [ ] 活动创建/报名/签到
- [ ] 移动端访问测试（至少 iOS Safari + Android Chrome）
- [ ] 所有页面无 Broken Link

#### 阶段 5 — 安全检查

- [ ] HTTPS 强制生效
- [ ] 未登录无法访问任何需要认证的页面
- [ ] 普通学生无法访问 /admin
- [ ] 普通学生无法执行管理操作
- [ ] SERVICE_ROLE_KEY 未被前端打包
- [ ] 数据库备份已创建

#### 阶段 6 — 上线

- [ ] 班级通知群发布上线公告（含登录指引）
- [ ] 初始密码已分发给每位学生
- [ ] 反馈渠道建立（微信群 / Issue tracker）

---

## 附录 A：首次部署操作记录

| 步骤 | 命令/操作 | 负责人 | 完成 |
|------|-----------|--------|:--:|
| 1 | `npx supabase link --project-ref <prod-ref>` | DevOps | ⬜ |
| 2 | `npx supabase db push` | DevOps | ⬜ |
| 3 | 创建 Storage Buckets | DevOps | ⬜ |
| 4 | 配置 Auth Settings | DevOps | ⬜ |
| 5 | 创建管理员账号 | Admin | ⬜ |
| 6 | 导入学生账号 | Admin | ⬜ |
| 7 | 功能测试 | DevOps + Admin | ⬜ |
| 8 | 安全测试 | DevOps | ⬜ |
| 9 | 上线公告 | Admin | ⬜ |

---

> **下一步：** 进入 `07_Security.md` — 安全设计
