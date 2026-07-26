# 05 — Coding Standard

> 版本：v1.0
> 最后更新：2026-07-25
> 适用范围：Class2502 全项目 · Claude Code · 全体开发者

---

## 1. Coding Philosophy

### 1.1 代码质量目标

| 目标 | 标准 |
|------|------|
| **可读性优先** | 代码是写给人读的。命名清晰 > 注释补救 > 文档补充 |
| **删除勇气** | 宁可删代码也不注释掉。Git 历史会记住一切 |
| **最小惊讶** | 代码行为符合直觉。不在意料之外做副作用 |
| **显式优于隐式** | 不依赖隐式类型转换、隐式全局状态、隐式依赖 |
| **一次只做一件事** | 一个函数一个职责，一个组件一个目的 |

### 1.2 可维护性原则

```
代码 3 个月后回来看，能否在 5 分钟内理解意图？
        │
        ├── 能 → 通过
        │
        └── 不能 → 重构（命名/拆分/注释）
```

| 原则 | 实践 |
|------|------|
| DRY（Don't Repeat Yourself） | 相同逻辑出现 2 次 → 抽取函数；出现 3 次 → 抽取组件 |
| KISS（Keep It Simple） | 不为了"未来可能需要"而过度抽象 |
| YAGNI（You Ain't Gonna Need It） | 不提前实现 V2/V3 功能 |
| 渐进增强 | 先做最简单可用版本，再逐步完善 |

### 1.3 可扩展性原则

| 场景 | 做法 |
|------|------|
| 新增功能模块 | 在 `components/features/` 下新建目录，不改动已有文件 |
| 修改数据库 | 新增 migration 文件，不修改已有 migration |
| 新增 API | 在 `lib/actions/` 下新增文件或函数 |
| 新增角色 | 在 `roles` 表插入 + 新增 RLS policy，不改现有 policy |

---

## 2. Project Structure Rules

### 2.1 目录树与职责

```
class2502/
├── app/                        # Next.js App Router（仅路由和页面组装）
│   ├── (auth)/                 # 认证路由组（login, change-password）
│   │   └── login/
│   │       └── page.tsx        # ✅ 登录页面（组装 UI 组件 + 调用 Action）
│   ├── (dashboard)/            # 主应用路由组（需登录）
│   │   ├── layout.tsx          # Sidebar + TopBar + Main 布局壳
│   │   ├── page.tsx            # Dashboard 首页
│   │   ├── notices/            # 通知模块
│   │   ├── courses/            # 课程模块
│   │   ├── resources/          # 学习资源模块
│   │   ├── members/            # 班级成员模块
│   │   ├── albums/             # 班级相册模块
│   │   ├── activities/         # 活动模块
│   │   ├── files/              # 文件中心模块
│   │   ├── profile/            # 个人中心模块
│   │   └── admin/              # 后台管理模块
│   └── api/
│       └── download/           # 文件下载 Route Handler
│           └── route.ts
│
├── components/                 # 所有 React 组件（纯 UI，无数据获取）
│   ├── ui/                     # shadcn/ui 基础组件（button, card, badge, input...）
│   ├── layout/                 # 布局组件（Sidebar, MobileNav, AppShell, TopBar）
│   ├── common/                 # 通用业务无关组件（EmptyState, Skeleton, PageTransition）
│   └── features/               # 业务功能组件
│       ├── notice/             # NoticeCard, NoticeList, NoticeForm
│       ├── course/             # CourseCard, CourseGrid, CourseFileList
│       ├── activity/           # ActivityCard, ActivityForm, RegistrationList
│       ├── album/              # AlbumGrid, PhotoUploader, PhotoViewer
│       ├── resource/           # ResourceCard, ResourceFilter
│       ├── file/               # FileList, FileUploader
│       └── admin/              # StudentTable, StatsCard, ImportDialog
│
├── lib/                        # 业务逻辑（纯函数/类，无 JSX）
│   ├── actions/                # Server Actions（'use server'）
│   │   ├── auth.ts
│   │   ├── student.ts
│   │   ├── notice.ts
│   │   ├── course.ts
│   │   ├── resource.ts
│   │   ├── activity.ts
│   │   ├── album.ts
│   │   ├── file.ts
│   │   ├── search.ts
│   │   └── admin.ts
│   ├── supabase/               # Supabase Client 封装
│   │   ├── client.ts           # Browser client
│   │   ├── server.ts           # Server client
│   │   ├── admin.ts            # Service role client（仅 admin actions 使用）
│   │   └── queries.ts          # 通用查询辅助（soft-delete 过滤等）
│   ├── validations/            # Zod Schema
│   │   ├── auth.ts
│   │   ├── notice.ts
│   │   ├── course.ts
│   │   ├── resource.ts
│   │   ├── activity.ts
│   │   ├── album.ts
│   │   └── file.ts
│   ├── auth.ts                 # getCurrentUser() · requireRole()
│   ├── utils.ts                # 通用工具函数
│   └── constants.ts            # 全局常量
│
├── hooks/                      # 自定义 React Hooks（Client Component only）
│   ├── use-current-user.ts
│   └── use-file-upload.ts
│
├── types/                      # TypeScript 类型定义
│   ├── index.ts                # 数据库类型（Supabase CLI 生成）
│   └── api.ts                  # API 请求/响应类型
│
├── public/                     # 静态资源
│   └── logo.svg
│
├── docs/                       # 设计文档（本项目）
├── supabase/
│   └── migrations/             # 数据库迁移
│
├── .env.local                  # 环境变量（不提交）
├── .env.example                # 环境变量模板（提交）
├── tailwind.config.ts
├── tsconfig.json
├── next.config.ts
├── package.json
└── CLAUDE.md                   # Claude Code 项目指令
```

### 2.2 目录职责铁律

| 目录 | 可以 | 禁止 |
|------|------|------|
| `app/` | 路由、页面组装、layout、metadata | 业务逻辑、数据库查询、复杂状态管理 |
| `components/` | JSX、UI 逻辑、展示状态 | Server Action 调用、Supabase 查询、数据获取 |
| `lib/actions/` | Server Action 定义、权限检查、数据库操作 | JSX、React Hooks |
| `lib/validations/` | Zod Schema 定义 | 业务逻辑 |
| `hooks/` | 自定义 Hook（需 `'use client'`） | Server-only 逻辑 |
| `types/` | 类型定义 | 运行时逻辑 |

---

## 3. Naming Convention

### 3.1 文件命名

| 类型 | 规范 | 示例 |
|------|------|------|
| React 组件文件 | `kebab-case.tsx` | `notice-card.tsx`, `course-form.tsx` |
| Server Action 文件 | `kebab-case.ts` | `notice.ts`, `activity.ts` |
| Hook 文件 | `kebab-case.ts` | `use-current-user.ts` |
| 类型文件 | `kebab-case.ts` | `api.ts` |
| 页面路由 | `page.tsx` / `layout.tsx` / `loading.tsx` | Next.js 约定 |
| 常量文件 | `kebab-case.ts` | `constants.ts` |
| 文档文件 | `NN_DocumentName.md` | `05_Coding_Standard.md` |

### 3.2 代码命名

| 类型 | 规范 | 示例 |
|------|------|------|
| React Component | **PascalCase** | `NoticeCard`, `CourseForm`, `AppShell` |
| Server Action 函数 | **camelCase** + 动词前缀 | `createNotice`, `updateProfile`, `deleteCourseFile` |
| 工具函数 | **camelCase** | `formatDate`, `getCurrentUser`, `cn` |
| React Hook | **camelCase** + `use` 前缀 | `useCurrentUser`, `useFileUpload` |
| Zod Schema | **PascalCase** + `Schema` 后缀 | `CreateNoticeSchema`, `UpdateProfileSchema` |
| TypeScript 类型 | **PascalCase** | `NoticeWithAuthor`, `ActivityDetail` |
| 常量 | **UPPER_SNAKE_CASE** | `AUTH_DOMAIN`, `MAX_FILE_SIZE` |
| 变量 | **camelCase** | `noticeList`, `currentUserId` |
| 数据库表 | **snake_case**（复数） | `students`, `course_files`, `activity_members` |
| 数据库字段 | **snake_case** | `student_id`, `created_at`, `is_published` |
| Supabase Storage 桶 | **kebab-case** | `course-files`, `activity-covers` |
| 环境变量 | **UPPER_SNAKE_CASE** | `NEXT_PUBLIC_SUPABASE_URL` |

### 3.3 命名原则

- **不要缩写**：`getUserProfile` 不是 `getUsrProf`
- **不要类型前缀**：`name` 不是 `strName`，`users` 不是 `arrUsers`
- **布尔值加前缀**：`isPublished`, `hasAccess`, `canEdit`
- **数组用复数**：`notices` 不是 `noticeList`
- **事件处理**：`handle` + 动作，如 `handleSubmit`, `handleDelete`

---

## 4. TypeScript Rules

### 4.1 编译配置

```json
// tsconfig.json 关键设置
{
  "compilerOptions": {
    "strict": true,                    // ✅ 必须
    "noUncheckedIndexedAccess": true,  // ✅ 必须（防止 undefined 索引）
    "noImplicitReturns": true,         // ✅ 必须
    "noFallthroughCasesInSwitch": true,// ✅ 必须
    "forceConsistentCasingInFileNames": true
  }
}
```

### 4.2 禁止项

| 禁止 | 替代方案 |
|------|----------|
| `any` | 使用 `unknown` + 类型守卫、`Record<string, unknown>`、泛型 |
| `@ts-ignore` | 修复类型错误，或使用 `@ts-expect-error` + 注释说明原因 |
| `as` 强制断言（无校验） | 使用 Zod parse、类型守卫函数 |
| `// @ts-nocheck` | 永不使用 |

### 4.3 Interface vs Type

| 场景 | 使用 |
|------|------|
| 对象形状定义 | `interface`（优先） |
| 联合类型 | `type` |
| 函数签名 | `type`（或 `interface` + call signature） |
| 组件 Props | `interface` |
| API 返回类型 | `type`（搭配 `ActionResult<T>`） |

### 4.4 类型导入/导出

```typescript
// ✅ 使用 type 关键字导入类型
import type { Notice, CreateNoticeInput } from '@/types';

// ✅ 导出类型
export type { NoticeWithAuthor };

// ❌ 混合值和类型导入
import { createNotice, type Notice } from './notice'; // 分开写
```

### 4.5 泛型使用

```typescript
// ✅ 合理泛型
function groupBy<T, K extends keyof T>(items: T[], key: K): Map<T[K], T[]> { ... }

// ❌ 过度泛型（只有一个调用点不需要泛型）
function getFirst<T>(arr: T[]): T | undefined { ... } // 无意义包装
```

---

## 5. React Rules

### 5.1 Server Component First

**默认原则：所有组件先写成 Server Component。**

只有遇到以下需求时才加 `'use client'`：

| 需求 | 示例 |
|------|------|
| 状态管理 | `useState`, `useReducer` |
| 副作用 | `useEffect`, `useLayoutEffect` |
| 浏览器 API | `localStorage`, `window`, `document` |
| 事件处理 | `onClick`, `onChange`, `onSubmit` |
| React Context | `useContext`, `createContext` |
| 动画 | Framer Motion `motion.*` 组件 |
| 自定义 Hook | 任何使用了上述特性的 Hook |

### 5.2 Client Component 隔离原则

```typescript
// ✅ Server Component 包裹 Client Component
// app/(dashboard)/notices/page.tsx (Server Component)
import { createServerClient } from '@/lib/supabase/server';
import { NoticeList } from '@/components/features/notice/notice-list'; // Client
import { NoticeFilters } from '@/components/features/notice/notice-filters'; // Client

export default async function NoticesPage() {
  const supabase = createServerClient();
  const { data: notices } = await supabase.from('notices').select('*');
  
  return (
    <div>
      <NoticeFilters />
      <NoticeList notices={notices} />
    </div>
  );
}
```

```typescript
// ✅ Client Component 只含交互逻辑
// components/features/notice/notice-filters.tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export function NoticeFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // 筛选交互逻辑 ...
  
  return ( ... );
}
```

### 5.3 组件拆分原则

| 层级 | 职责 |
|------|------|
| **Page** (`app/**/page.tsx`) | 数据获取 + 组装子组件。不写 UI 细节 |
| **Feature 组件** | 业务 UI 逻辑。不直接访问数据库 |
| **UI 组件** (`components/ui/`) | 纯展示。无业务逻辑 |

### 5.4 JSX 规则

```typescript
// ✅ 条件渲染使用三元或 &&
{isLoading ? <Skeleton /> : <Content />}
{hasError && <ErrorBanner />}

// ❌ 复杂的条件嵌套（抽取为变量）
const content = isLoading ? <Skeleton /> : hasError ? <Error /> : <Data />;

// ✅ 列表渲染使用唯一 key（不用 index）
{notices.map((notice) => (
  <NoticeCard key={notice.id} notice={notice} />
))}

// ✅ Fragment 简写
<>
  <Header />
  <Main />
</>

// ❌ null 返回 → 使用条件渲染
{show && <Component />}  // ✅
{show ? <Component /> : null}  // ❌ 啰嗦
```

---

## 6. Component Rules

### 6.1 组件大小限制

| 指标 | 上限 | 超过后必须拆分 |
|------|------|---------------|
| 行数 | 200 行 | 抽取子组件或 Hook |
| Props 数量 | 8 个 | 考虑组合模式或 context |
| 嵌套层级 | 4 层 | 抽取子组件 |
| 内部函数 | 5 个 | 抽取到组件外或 Hook |

### 6.2 Props 设计

```typescript
// ✅ 明确的 Props 接口
interface NoticeCardProps {
  notice: NoticeWithAuthor;
  onDelete?: (id: string) => void;
  variant?: 'default' | 'compact';
}

// ❌ 避免过度传递
interface ComponentProps {
  user: User;
  // 传递整个 user 对象，不要 user.id, user.name, user.email 全拆开传
}

// ✅ 可选 Props 提供默认值
export function NoticeCard({ notice, variant = 'default' }: NoticeCardProps) {
```

### 6.3 导出规范

```typescript
// ✅ 命名导出（便于 IDE 跳转和重构）
export function NoticeCard() { ... }

// ❌ 默认导出（除非 Next.js 强制要求：page.tsx, layout.tsx）
export default function NoticeCard() { ... }
```

### 6.4 组件文件结构

```typescript
// 1. 类型导入
import type { NoticeCardProps } from '@/types';

// 2. 库导入
import { motion } from 'motion/react';

// 3. 内部导入
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';

// 4. 组件定义
export function NoticeCard({ notice, onDelete }: NoticeCardProps) {
  // 4a. Hooks
  // 4b. Derived state
  // 4c. Event handlers
  // 4d. Conditional returns (loading, empty, error)
  // 4e. Main return (JSX)
}
```

---

## 7. shadcn/ui Rules

### 7.1 优先使用 shadcn/ui

| 需求 | 使用 |
|------|------|
| 按钮 | `Button`（Primary / Secondary / Ghost / Outline / Destructive） |
| 卡片 | `Card`, `CardHeader`, `CardTitle`, `CardContent` |
| 输入框 | `Input` |
| 标签 | `Badge` |
| 弹窗 | `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle` |
| 下拉 | `DropdownMenu`, `DropdownMenuContent`, `DropdownMenuItem` |
| 表格 | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableCell` |
| 选择 | `Select`, `SelectTrigger`, `SelectContent`, `SelectItem` |
| 标签页 | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` |
| 提示 | `Tooltip` |
| 分隔线 | `Separator` |
| 头像 | `Avatar`, `AvatarImage`, `AvatarFallback` |
| 表单 | `Label`, `Form` (react-hook-form 集成) |
| 骨架 | `Skeleton` |
| 吐司 | `useToast` / `toast` |

### 7.2 禁止行为

| 禁止 | 原因 |
|------|------|
| 手写 Button CSS | 用 shadcn/ui Button |
| 手写 Dialog | 用 shadcn/ui Dialog |
| 手写 Dropdown | 用 shadcn/ui DropdownMenu |
| shadcn/ui 默认样式不改 | 必须按 Design System Section 8 定制 |

### 7.3 组件注册

```bash
# 按需安装，不一次性安装所有组件
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add badge
# ...
```

---

## 8. Tailwind CSS Rules

### 8.1 颜色纪律

```typescript
// ✅ 使用 Design System 定义的 Token
className="text-primary"            // blue-600
className="bg-secondary"            // zinc-100
className="text-destructive"        // red-600
className="text-muted-foreground"   // zinc-500

// ✅ 使用 shadcn/ui 的语义化 class
className="bg-card text-card-foreground"
className="border-border"

// ❌ 禁止任意颜色
className="bg-[#2563eb]"           // 用 bg-primary
className="text-red-500"           // 用 text-destructive
className="bg-zinc-800"            // 用语义 token

// ✅ Tailwind class 排序（自动格式化）
// layout → spacing → color → border → radius → shadow → typography
className="flex items-center gap-4 px-6 py-4 bg-white border border-zinc-200 rounded-2xl shadow-sm text-sm"
```

### 8.2 Class 组织

```typescript
// ✅ 抽取重复组合
const cardClass = cn(
  'bg-white rounded-2xl p-6 shadow-sm border border-zinc-100',
  isHoverable && 'hover:shadow-md transition-shadow duration-200',
  className
);

// ✅ 使用 cn() 合并 class
import { cn } from '@/lib/utils';
className={cn('base-class', condition && 'conditional-class', props.className)}
```

### 8.3 禁止项

| 禁止 | 替代方案 |
|------|----------|
| `style={{}}` 内联样式 | Tailwind class |
| `!important` | 重构组件或调整特异性 |
| 动态拼接 class 字符串 | 使用 `cn()` |
| 超过 15 个 class 的单个元素 | 拆分为子组件或抽取变量 |
| `@apply` 滥用 | 优先组件化，`@apply` 仅用于全局基础样式 |

---

## 9. State Management

### 9.1 状态分类

| 类型 | 用什么 | 示例 |
|------|--------|------|
| **Server State** | Server Component 直接 fetch | 通知列表、课程信息、活动详情 |
| **Form State** | React Hook Form | 登录表单、创建通知、编辑资料 |
| **UI State** | `useState` / `useReducer` | Dialog 开关、Tab 切换、Loading 状态 |
| **URL State** | `useSearchParams` / `useRouter` | 搜索词、分页、筛选条件 |
| **Global State** | React Context（谨慎） | 当前用户信息、Sidebar 折叠状态 |
| **Real-time State** | Supabase Realtime（V2） | 新通知推送、活动报名更新 |

### 9.2 状态管理铁律

| 规则 | 说明 |
|------|------|
| **Server State 不下放** | 通知列表数据在 Server Component 获取 → props 传给 Client Component |
| **不用 Redux/Zustand** | 项目规模不需要全局状态库（≤5 个全局状态） |
| **Context 不超过 3 个** | `AuthContext` + `SidebarContext`，不再增加 |
| **URL 是真实来源** | 搜索/筛选/分页参数存在 URL，支持分享和后退 |
| **不在 Client Component 中 fetch** | 数据获取全部在 Server Component 或 Server Action |

### 9.3 Context 使用模板

```typescript
// lib/auth-context.tsx
'use client';

import { createContext, useContext } from 'react';
import type { CurrentUser } from '@/types';

const AuthContext = createContext<CurrentUser | null>(null);

export function AuthProvider({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const user = useContext(AuthContext);
  if (!user) throw new Error('useAuth must be used within AuthProvider');
  return user;
}
```

---

## 10. Data Fetching Rules

### 10.1 获取数据（Read）

```typescript
// ✅ Server Component 直接查询
// app/(dashboard)/notices/page.tsx
export default async function NoticesPage() {
  const supabase = createServerClient();
  const { data: notices } = await supabase
    .from('notices')
    .select('*, author:students(name, avatar_url)')
    .filter('deleted_at', 'is', null)
    .order('is_pinned', { ascending: false })
    .order('published_at', { ascending: false });

  return <NoticeList notices={notices ?? []} />;
}

// ❌ 禁止在 Client Component 中直接查询
// ❌ 禁止在 useEffect 中 fetch 数据（首屏）
```

### 10.2 写入数据（Create / Update / Delete）

```typescript
// ✅ Client Component 调用 Server Action
'use client';
import { createNotice } from '@/lib/actions/notice';

export function NoticeForm() {
  const handleSubmit = async (formData: FormData) => {
    const result = await createNotice({
      title: formData.get('title') as string,
      content: formData.get('content') as string,
      category: formData.get('category') as NoticeCategory,
    });
    
    if (result.success) {
      toast.success('通知发布成功');
    } else {
      toast.error(result.error.message);
    }
  };
}

// ❌ 禁止 Client Component 直接调用 supabase.from().insert()
```

### 10.3 数据流总结

```
┌───────────────────────────────────────────────┐
│               DATA FLOW RULES                  │
│                                                │
│  Read  → Server Component → props → Client     │
│  Write → Client → Server Action → Supabase     │
│  File  → Client → Server Action → Storage      │
│  Auth  → Client → Server Action → Supabase Auth│
│  Admin → Client → Server Action → Admin Client │
│                                                │
│  NEVER: Client → Supabase (直接)               │
└───────────────────────────────────────────────┘
```

---

## 11. Supabase Rules

### 11.1 Client 使用规范

```typescript
// lib/supabase/client.ts
// ✅ Browser Client — 仅用于 Auth 操作（登录/登出/session 管理）
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// lib/supabase/server.ts
// ✅ Server Client — Server Components 和 Server Actions
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: (cookies) => { ... } } }
  );
}

// lib/supabase/admin.ts
// ⚠️ Admin Client — 仅 lib/actions/admin.ts 使用
// 绝不暴露给客户端或一般 Server Action
import { createClient } from '@supabase/supabase-js';

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
```

### 11.2 安全规则

| 规则 | 说明 |
|------|------|
| `SUPABASE_SERVICE_ROLE_KEY` 只在 `admin.ts` 使用 | 绝不出现在客户端代码 |
| RLS 始终启用 | 不在开发环境关闭 RLS |
| Auth 操作通过 Server Action | 不在 Client Component 中直接调用 `signIn` |
| Storage 上传路径包含 userId | 防止覆盖他人文件 |
| 数据库查询固定 `.select()` 字段 | 不用 `select('*')`（除非明确需要） |

### 11.3 环境变量

```bash
# .env.local（不提交）
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...    # ⚠️ 仅服务端

# .env.example（提交，值留空）
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # 仅管理员需要
```

---

## 12. Form Rules

### 12.1 统一技术栈

```
React Hook Form     ← 表单状态管理
    +
Zod                 ← 验证 Schema
    +
shadcn/ui Form      ← UI 组件封装
```

### 12.2 标准模板

```typescript
// components/features/notice/notice-form.tsx
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CreateNoticeSchema } from '@/lib/validations/notice';

type FormValues = z.infer<typeof CreateNoticeSchema>;

export function NoticeForm() {
  const form = useForm<FormValues>({
    resolver: zodResolver(CreateNoticeSchema),
    defaultValues: {
      title: '',
      content: '',
      category: 'general',
      isPinned: false,
      publishNow: true,
    },
  });

  async function onSubmit(values: FormValues) {
    const result = await createNotice(values);
    if (result.success) {
      form.reset();
      toast.success('发布成功');
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>标题</FormLabel>
              <FormControl>
                <Input placeholder="输入通知标题" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* ... more fields */}
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? '发布中...' : '发布通知'}
        </Button>
      </form>
    </Form>
  );
}
```

### 12.3 表单验证规则

| 场景 | 验证 |
|------|------|
| 必填字段 | Zod `min(1)` |
| 字符串长度 | `min(N)`, `max(N)` |
| 格式匹配 | `.regex()` |
| 枚举值 | `z.enum([...])` |
| 文件 | 检查 `size`, `type` |

---

## 13. Error Handling

### 13.1 统一返回格式

```typescript
// 所有 Server Action 使用统一返回类型
type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: { code: ErrorCode; message: string } };
```

### 13.2 Server Action 错误处理模板

```typescript
'use server';

export async function deleteNotice(id: string): Promise<ActionResult<void>> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: { code: 'AUTH_REQUIRED', message: '请先登录' } };
    }

    const supabase = await createServerClient();
    const { data: notice } = await supabase.from('notices').select('author_id').eq('id', id).single();
    
    if (!notice) {
      return { success: false, error: { code: 'NOT_FOUND', message: '通知不存在' } };
    }
    if (notice.author_id !== user.id && user.role !== 'admin') {
      return { success: false, error: { code: 'PERMISSION_DENIED', message: '无权删除此通知' } };
    }

    const { error } = await supabase
      .from('notices')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
    
    revalidatePath('/notices');
    return { success: true, data: undefined };
  } catch (error) {
    console.error('[deleteNotice]', error);
    return { success: false, error: { code: 'DATABASE_ERROR', message: '操作失败，请稍后重试' } };
  }
}
```

### 13.3 客户端错误处理

```typescript
// ✅ 展示错误信息
const result = await deleteNotice(noticeId);
if (!result.success) {
  toast.error(result.error.message);
  return;
}
toast.success('通知已删除');

// ✅ 表单错误展示在字段下方
<FormMessage /> // React Hook Form + Zod 自动处理

// ❌ 不要把 raw error 展示给用户
toast.error(error.message);  // 可能暴露内部信息
```

---

## 14. Loading & Empty State

### 14.1 三种必须处理的状态

```typescript
// app/(dashboard)/notices/page.tsx
export default async function NoticesPage() {
  const supabase = await createServerClient();
  const { data: notices, error } = await supabase.from('notices').select('*');
  
  // ❌ 没有处理 loading — Next.js loading.tsx 处理
  // ❌ 没有处理 empty
  // ❌ 没有处理 error
  
  return <NoticeList notices={notices} />;
}

// ✅ 必须提供：
// 1. app/(dashboard)/notices/loading.tsx — Skeleton 占位
// 2. app/(dashboard)/notices/error.tsx — 错误提示
// 3. 组件内 Empty State
```

### 14.2 各状态实现

```typescript
// loading.tsx
export default function NoticesLoading() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  );
}

// error.tsx
'use client';
export default function NoticesError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <AlertTriangle className="h-12 w-12 text-zinc-300" />
      <h2 className="mt-4 text-lg font-medium text-zinc-600">加载失败</h2>
      <p className="mt-1 text-sm text-zinc-400">{error.message}</p>
      <Button onClick={reset} variant="outline" className="mt-4">重试</Button>
    </div>
  );
}

// Empty State（组件内）
{notices.length === 0 && (
  <div className="flex flex-col items-center justify-center py-16">
    <Inbox className="h-12 w-12 text-zinc-300" />
    <h3 className="mt-4 text-lg font-medium text-zinc-600">暂无通知</h3>
    <p className="mt-1 text-sm text-zinc-400">有新的通知时会在这里展示</p>
  </div>
)}
```

---

## 15. Image Handling

### 15.1 图片类型与处理

| 场景 | 存储桶 | 最大大小 | 允许格式 | 压缩 |
|------|--------|----------|----------|------|
| 头像 | `avatars` | 2MB | jpg, png, webp | 缩放到 200x200 |
| 相册照片 | `photos` | 10MB | jpg, png, webp, heic | 生成缩略图 400px 宽 |
| 活动封面 | `activity-covers` | 5MB | jpg, png, webp | 缩放到 1200px 宽 |
| 课件/文件 | `course-files`, `files` | 50MB | pdf, doc, ppt, xls, zip | 不压缩 |

### 15.2 上传流程

```typescript
// lib/actions/album.ts
'use server';

export async function uploadPhotos(albumId: string, files: File[]): Promise<ActionResult<PhotoInfo[]>> {
  const user = await getCurrentUser();
  
  const results: PhotoInfo[] = [];
  for (const file of files) {
    // 1. 验证
    if (file.size > 10 * 1024 * 1024) {
      return { success: false, error: { code: 'FILE_TOO_LARGE', message: `${file.name} 超过10MB限制` } };
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return { success: false, error: { code: 'FILE_TYPE_NOT_ALLOWED', message: `不支持 ${file.type} 格式` } };
    }

    // 2. 上传到 Storage
    const ext = file.name.split('.').pop();
    const path = `${albumId}/${crypto.randomUUID()}.${ext}`;
    await supabase.storage.from('photos').upload(path, file);

    // 3. 获取 URL
    const { data: urlData } = supabase.storage.from('photos').getPublicUrl(path);

    // 4. 写入数据库
    const { data: photo } = await supabase
      .from('photos')
      .insert({
        album_id: albumId,
        url: urlData.publicUrl,
        file_size: file.size,
        uploaded_by: user.id,
      })
      .select()
      .single();

    results.push(photo);
  }

  revalidatePath(`/albums/${albumId}`);
  return { success: true, data: results };
}
```

### 15.3 Next.js Image 组件

```typescript
// ✅ 使用 next/image（自动优化）
import Image from 'next/image';

<Image
  src={photo.url}
  alt={photo.title ?? '照片'}
  width={photo.width ?? 400}
  height={photo.height ?? 300}
  className="rounded-2xl object-cover"
  placeholder="blur"
  blurDataURL={photo.thumbnail_url}
/>

// ❌ 禁止裸 <img> 标签
```

---

## 16. Animation Rules

### 16.1 遵循 Design System Section 11

| 场景 | 实现 | 时长 | Easing |
|------|------|------|--------|
| 页面进入 | `opacity` + `y: 8 → 0` | 0.3s | `[0.16, 1, 0.3, 1]` |
| 列表 stagger | 同上 + `delay: i * 0.03` | 0.3s | 同上 |
| Card hover | `scale: 1.01` | 0.2s | `ease-out` |
| Button active | `scale: 0.98` | 0.1s | `ease-out` |
| Dialog | `scale: 0.95 → 1` + `opacity` | 0.2s | `[0.16, 1, 0.3, 1]` |

### 16.2 代码规范

```typescript
// ✅ 从 motion/react 导入
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

// ✅ 尊重 reduced motion
const reduce = useReducedMotion();
<motion.div
  initial={reduce ? false : { opacity: 0, y: 8 }}
  animate={{ opacity: 1, y: 0 }}
/>

// ✅ Client Component 隔离（动画组件必须 'use client'）
'use client';

// ❌ 禁止
// - window.addEventListener('scroll', ...)
// - GSAP ScrollTrigger（本产品不需要滚动叙事）
// - 无限循环动画（除 Skeleton）
// - 大型页面过渡编排
```

---

## 17. Security Rules

### 17.1 必检清单

| 检查项 | 说明 |
|--------|------|
| 权限检查 | 每个 Server Action 第一步调用 `getCurrentUser()` |
| 角色检查 | 写操作检查 `role`（student/comittee/admin） |
| 所有权检查 | 修改/删除操作检查 `author_id === user.id` |
| 输入验证 | 所有用户输入通过 Zod Schema 验证 |
| SQL 注入 | 使用 Supabase SDK（参数化查询），不拼接 SQL |
| XSS | React 默认转义；Markdown 渲染使用安全库 |
| 文件上传 | 验证文件类型（MIME + 扩展名）、大小限制、路径消毒 |
| CSRF | Next.js Server Action 自动内置 CSRF 保护 |
| 环境变量 | `SUPABASE_SERVICE_ROLE_KEY` 仅服务端可访问 |

### 17.2 权限检查模板

```typescript
// lib/auth.ts
export async function getCurrentUser(): Promise<CurrentUser | null> { ... }

export async function requireAuth(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error('AUTH_REQUIRED');
  return user;
}

export async function requireRole(...roles: string[]): Promise<CurrentUser> {
  const user = await requireAuth();
  if (!roles.includes(user.role)) throw new Error('PERMISSION_DENIED');
  return user;
}

export async function requireOwnershipOrAdmin(
  table: string,
  recordId: string,
  ownerField: string
): Promise<CurrentUser> {
  const user = await requireAuth();
  if (user.role === 'admin') return user;
  
  const supabase = await createServerClient();
  const { data } = await supabase.from(table).select(ownerField).eq('id', recordId).single();
  
  if (!data || data[ownerField] !== user.id) throw new Error('PERMISSION_DENIED');
  return user;
}
```

### 17.3 敏感操作审计

| 操作 | 日志 |
|------|------|
| 管理员重置密码 | 记录操作人 + 目标用户 + 时间 |
| 学生导入 | 记录导入数量 + 操作人 + 时间 |
| 角色变更 | 记录旧角色 → 新角色 + 操作人 |
| 永久删除 | 记录被删除数据摘要 + 操作人 |

---

## 18. Git Workflow

### 18.1 Branch 策略

```
main                    ← 生产就绪（部署到 Vercel）
  └── develop           ← 开发主线（集成测试）
        ├── feat/xxx    ← 新功能
        ├── fix/xxx     ← Bug 修复
        ├── docs/xxx    ← 文档更新
        └── refactor/xxx← 重构
```

### 18.2 Commit 规范

采用 Conventional Commits：

```
<type>(<scope>): <subject>

feat(notice): add notice create form
fix(auth): handle expired session redirect
docs(api): update notice endpoints
refactor(course): extract CourseCard to shared component
chore(deps): upgrade next to 15.1
style(dashboard): adjust card spacing on mobile
```

| Type | 用途 |
|------|------|
| `feat` | 新功能 |
| `fix` | Bug 修复 |
| `docs` | 文档变更 |
| `refactor` | 重构（不改功能） |
| `chore` | 构建/依赖/工具 |
| `style` | 样式调整（UI 不变） |
| `perf` | 性能优化 |
| `test` | 测试 |

### 18.3 提交要求

```
每个 commit:
- 单一目的（一个 commit 只做一件事）
- 可以通过 CI
- 不包含 TODO / 注释代码
- 不包含 console.log（除非是错误日志）
- 提交信息 50 字符以内
```

---

## 19. Code Review Checklist

### 19.1 功能检查

- [ ] 功能是否按 PRD / API 文档实现？
- [ ] 边界情况是否处理？（空数据、大数据量、并发）
- [ ] 加载/空/错误状态是否齐全？
- [ ] 移动端是否正常？

### 19.2 类型检查

- [ ] `tsc --noEmit` 是否通过？
- [ ] 有无 `any` 或 `@ts-ignore`？
- [ ] Props 类型是否完整？

### 19.3 权限检查

- [ ] Server Action 是否有 `getCurrentUser()`？
- [ ] 写操作是否验证了角色和所有权？
- [ ] 是否使用了正确的 Supabase Client（非 admin）？

### 19.4 性能检查

- [ ] 图片是否使用 `next/image`？
- [ ] Client Component 是否合理？（非必要不加 `'use client'`）
- [ ] 列表是否分页？

### 19.5 UI 一致性

- [ ] 颜色是否来自 Design System 色板？
- [ ] 间距是否匹配 Spacing System？
- [ ] 组件是否来自 shadcn/ui（非手写）？
- [ ] 字号是否匹配 Typography System？

### 19.6 安全

- [ ] 用户输入是否经过 Zod 验证？
- [ ] 文件上传是否有类型/大小限制？
- [ ] 敏感操作是否有日志？
- [ ] 无 `service_role` 泄漏？

---

## 20. Claude Code Rules

### 20.1 重要原则（必须遵守）

这是专门约束 Claude 在本项目的开发行为。每次修改代码前必须确认。

**📍 Golden Rule: 先读后写**

```
        收到任务
           │
           ▼
    阅读相关文件（Read / Glob / Grep）
           │
           ▼
    理解当前代码结构
           │
           ▼
    制定修改计划
           │
           ▼
    执行修改（Edit / Write）
           │
           ▼
    验证修改（Read 关键区域 / Bash 检查）
```

### 20.2 Claude 行为约束

| # | 规则 |
|---|------|
| 1 | **先阅读相关文件。** 不猜测项目结构、不假设文件存在 |
| 2 | **不修改无关文件。** 只改动完成任务所必需的文件 |
| 3 | **不删除已有功能。** 不删除现有代码、注释、配置，除非确认是无用的 |
| 4 | **不一次重构整个项目。** 每次改动聚焦单一目标 |
| 5 | **使用现有方案。** 已有 shadcn/ui 组件不自己写；已有 Server Action 模式不另起一套 |
| 6 | **每个文件修改前先 Read。** 确保有最新内容再 Edit |
| 7 | **遵循命名规范。** 文件名、函数名、变量名遵守 Section 3 |
| 8 | **不使用 `any`。** TypeScript strict mode |
| 9 | **颜色只用 Design Token。** 不写任意 hex |
| 10 | **不创建超过 200 行的组件。** 超过则拆分 |
| 11 | **Client Component 仅当必要时。** 默认 Server Component |
| 12 | **修改完成后报告。** 见 20.3 |

### 20.3 修改完成清单

每次代码修改后，Claude 必须输出：

```markdown
## 修改报告

### 修改文件
- [app/(dashboard)/notices/page.tsx](...) - 调整了 xxx
- [components/features/notice/notice-card.tsx](...) - 新增了 xxx

### 新增文件
- [components/features/notice/notice-form.tsx](...) - 通知创建表单

### 删除文件
- 无

### 验证结果
- TypeScript 编译: ✅ 通过 / ❌ 有错误
- 设计规范: ✅ 颜色/间距/组件均符合 Design System
- 权限: ✅ Server Action 包含 getCurrentUser() 检查

### 风险说明
- 无 / 需要注意 xxx
```

### 20.4 禁止的 Claude 行为

| ❌ 禁止 | ✅ 正确做法 |
|---------|------------|
| "我来重构整个项目结构" | "这个组件需要拆分，我把它移到 features/" |
| "我猜这个文件应该存在" | 先用 Glob 确认文件位置 |
| "我把这个组件重写了一遍" | 只修改需要改的部分 |
| "我添加了一个新的状态管理库" | 使用已有方案（Context + useState） |
| "我觉得之前的方案不好，全改了" | 遵循已有设计文档，不推翻重来 |
| 一次修改 10+ 个文件 | 分批提交，每次聚焦一个功能 |
| 不 Read 直接 Edit | 永远先 Read 再 Edit |

---

## 附录 A：快速参考卡片

### 新建一个功能模块

```
1. app/(dashboard)/xxx/page.tsx       ← 页面（Server Component）
2. app/(dashboard)/xxx/loading.tsx    ← Skeleton
3. app/(dashboard)/xxx/error.tsx      ← 错误处理
4. components/features/xxx/           ← 业务组件
5. lib/actions/xxx.ts                 ← Server Action
6. lib/validations/xxx.ts             ← Zod Schema
7. types/api.ts                       ← 类型定义（如需要）
```

### 新建一个 Server Action

```typescript
'use server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

const XxxSchema = z.object({ ... });
type ActionResult<T> = ...;

export async function xxxAction(input: z.infer<typeof XxxSchema>): Promise<ActionResult<...>> {
  // 1. Auth check
  const user = await getCurrentUser();
  if (!user) return { success: false, error: { code: 'AUTH_REQUIRED', message: '请先登录' } };
  
  // 2. Permission check
  if (user.role !== 'admin') return { success: false, error: { code: 'PERMISSION_DENIED', message: '无权限' } };
  
  // 3. Validation
  const parsed = XxxSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.message } };
  
  // 4. Database operation
  const supabase = await createServerClient();
  const { data, error } = await supabase.from('...').insert(parsed.data).select().single();
  if (error) return { success: false, error: { code: 'DATABASE_ERROR', message: '操作失败' } };
  
  // 5. Revalidate
  revalidatePath('/xxx');
  return { success: true, data };
}
```

---

> **下一步：** 进入 `06_Deployment.md` — 部署方案
