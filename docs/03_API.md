# 03 — API Design

> 版本：v1.0
> 最后更新：2026-07-25
> 架构：Next.js 15 Server Actions + Supabase Client

---

## 1. API 总体架构

### 1.1 数据流

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│                                                                 │
│  Server Component           Client Component                    │
│  (直接 query Supabase)      (调用 Server Action)                  │
│       │                          │                              │
│       │                          ▼                              │
│       │              Server Action ('use server')                │
│       │              ├── 参数验证 (Zod)                          │
│       │              ├── 权限检查 (getCurrentUser)               │
│       │              ├── 业务逻辑                                │
│       │              └── Supabase Client                        │
│       │                          │                              │
└───────┼──────────────────────────┼──────────────────────────────┘
        │                          │
        ▼                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SUPABASE (BaaS)                             │
│                                                                 │
│  Auth          Database       Storage         RLS               │
│  (登录/会话)    (PostgreSQL)   (文件存储)      (行级安全)         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 调用方式决策

| 场景 | 方式 | 原因 |
|------|------|------|
| 列表/详情读取 | Server Component 直接 query | 利用 RLS，无需额外服务层 |
| 创建/更新/删除 | Server Action | 需要验证、权限检查、副作用处理 |
| 文件上传 | Server Action | 需要先上传 Storage 再写入 DB |
| 文件下载 | Route Handler (`/api/download/...`) | 需要设置 Content-Disposition 响应头 |
| 搜索 | Server Action | 需要跨表查询 + 权限过滤 |
| Admin API | Server Action（带 admin 权限检查） | 需要绕过 RLS 限制 |

### 1.3 Server Action 文件组织

```
lib/
├── actions/
│   ├── auth.ts           # 登录、登出、修改密码
│   ├── student.ts        # 学生信息 CRUD
│   ├── notice.ts         # 通知 CRUD
│   ├── course.ts         # 课程 CRUD
│   ├── resource.ts       # 学习资源 CRUD
│   ├── activity.ts       # 活动 CRUD + 报名
│   ├── album.ts          # 相册 + 照片 CRUD
│   ├── file.ts           # 文件上传/删除
│   ├── search.ts         # 全局搜索
│   └── admin.ts          # 管理后台
├── supabase/
│   ├── client.ts         # Browser client (Client Components)
│   ├── server.ts         # Server client (Server Components + Actions)
│   ├── admin.ts          # Service role client (Admin operations)
│   ├── middleware.ts     # Auth middleware
│   └── queries.ts        # 通用查询辅助函数 (含 soft-delete 过滤)
├── validations/
│   ├── auth.ts           # Zod schemas for auth
│   ├── notice.ts         # Zod schemas for notices
│   ├── course.ts         # Zod schemas for courses
│   ├── resource.ts       # Zod schemas for resources
│   ├── activity.ts       # Zod schemas for activities
│   ├── album.ts          # Zod schemas for albums
│   └── file.ts           # Zod schemas for files
└── types/
    ├── index.ts          # TypeScript 类型 (从 Database 生成)
    └── api.ts            # API 请求/响应类型
```

### 1.4 通用模式

每个 Server Action 遵循统一模式：

```typescript
// lib/actions/notice.ts
'use server';

import { z } from 'zod';
import { createServerClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';

// 1. Zod 验证 schema
const CreateNoticeSchema = z.object({ ... });

// 2. 返回类型
type ActionResult<T = void> = 
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };

// 3. Server Action
export async function createNotice(
  input: z.infer<typeof CreateNoticeSchema>
): Promise<ActionResult<Notice>> {
  // Step 1: 获取当前用户
  const user = await getCurrentUser();
  if (!user) return { success: false, error: { code: 'AUTH_REQUIRED', message: '请先登录' } };
  
  // Step 2: 权限检查
  if (!['class_committee', 'admin'].includes(user.role)) {
    return { success: false, error: { code: 'PERMISSION_DENIED', message: '仅班委和管理员可创建通知' } };
  }
  
  // Step 3: 参数验证
  const parsed = CreateNoticeSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.message } };
  }
  
  // Step 4: 业务逻辑
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from('notices')
    .insert({ ...parsed.data, author_id: user.id })
    .select()
    .single();
  
  if (error) {
    return { success: false, error: { code: 'DATABASE_ERROR', message: error.message } };
  }
  
  // Step 5: revalidate (if needed)
  revalidatePath('/notices');
  
  return { success: true, data };
}
```

---

## 2. Authentication API

### 2.1 登录

| 属性 | 值 |
|------|-----|
| **名称** | `login` |
| **用途** | 学生使用学号 + 密码登录 |
| **文件** | `lib/actions/auth.ts` |
| **调用方式** | Server Action |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `studentId` | `string` | ✅ | 6位学号，如 `"250201"` |
| `password` | `string` | ✅ | 密码，最少8位 |

**流程：**

```
studentId = "250201"
       │
       ▼
email = "250201@class2502.njue.edu.cn"
       │
       ▼
supabase.auth.signInWithPassword({ email, password })
       │
       ├── 失败 → 返回 AUTH_INVALID_CREDENTIALS
       │
       └── 成功
             │
             ▼
       查询 students 表，获取 role
             │
             ▼
       更新 students.last_sign_in_at = now()
             │
             ▼
       检查 students.password_changed_at
             │
             ├── NULL → 返回 { requiresPasswordChange: true }
             │
             └── 有值 → 返回 { user, student, profile, role }
```

**返回数据：**

```typescript
// 首次登录（需要改密）
{
  success: true,
  data: {
    requiresPasswordChange: true,
    userId: "uuid"
  }
}

// 正常登录
{
  success: true,
  data: {
    user: User,            // Supabase Auth user
    student: Student,      // students 表记录
    profile: Profile,      // profiles 表记录
    role: "student" | "class_committee" | "admin"
  }
}
```

**错误情况：**

| 错误码 | 说明 | 处理 |
|--------|------|------|
| `AUTH_INVALID_CREDENTIALS` | 学号或密码错误 | 提示用户重新输入 |
| `AUTH_USER_NOT_FOUND` | 学号不存在 | 提示检查学号 |
| `AUTH_USER_INACTIVE` | 账号已被禁用 | 联系管理员 |
| `AUTH_TOO_MANY_REQUESTS` | 登录尝试过多 | 等待15分钟后重试 |

**Zod Schema：**

```typescript
const LoginSchema = z.object({
  studentId: z.string().regex(/^\d{6}$/, '学号为6位数字'),
  password: z.string().min(8, '密码至少8位'),
});
```

---

### 2.2 首次登录修改密码

| 属性 | 值 |
|------|-----|
| **名称** | `changePasswordOnFirstLogin` |
| **用途** | 首次登录或密码重置后强制修改密码 |
| **文件** | `lib/actions/auth.ts` |
| **调用方式** | Server Action |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `newPassword` | `string` | ✅ | 新密码，最少8位，含字母和数字 |

**流程：**

```
1. 验证当前用户已登录
2. supabase.auth.updateUser({ password: newPassword })
3. supabase.from('students').update({ password_changed_at: new Date().toISOString() }).eq('id', userId)
4. 返回成功
```

**返回数据：**

```typescript
{ success: true, data: { message: "密码修改成功" } }
```

**错误情况：**

| 错误码 | 说明 |
|--------|------|
| `AUTH_REQUIRED` | 未登录 |
| `AUTH_SAME_PASSWORD` | 新密码与旧密码相同 |

---

### 2.3 登出

| 属性 | 值 |
|------|-----|
| **名称** | `logout` |
| **用途** | 退出当前登录会话 |
| **文件** | `lib/actions/auth.ts` |
| **调用方式** | Server Action |

**输入：** 无

**流程：**

```
1. supabase.auth.signOut()
2. redirect('/login')
```

**返回：** 重定向到登录页，无返回值。

---

### 2.4 获取当前用户

| 属性 | 值 |
|------|-----|
| **名称** | `getCurrentUser` |
| **用途** | 获取当前登录用户的完整信息（供所有 Action 调用） |
| **文件** | `lib/auth.ts` |
| **调用方式** | 函数（非 Server Action，被其他 Action 内部调用） |

**流程：**

```
1. supabase.auth.getUser()
       │
       ├── 无用户 → 返回 null
       │
       └── 有用户
             │
             ▼
2. supabase.from('students')
     .select('*, roles(slug, name, permission_level), profiles(*)')
     .eq('id', user.id)
     .single()
       │
       ▼
3. 返回组合对象
```

**返回数据（`CurrentUser`）：**

```typescript
{
  id: string;              // auth.users.id = students.id
  studentId: string;       // 学号
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'student' | 'class_committee' | 'admin';
  roleName: string;        // '学生' | '班委' | '管理员'
  permissionLevel: number; // 1 | 5 | 10
  profile: Profile | null;
}
```

---

### 2.5 修改密码（已登录后）

| 属性 | 值 |
|------|-----|
| **名称** | `changePassword` |
| **用途** | 已登录用户主动修改密码 |
| **文件** | `lib/actions/auth.ts` |
| **调用方式** | Server Action |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `currentPassword` | `string` | ✅ | 当前密码（验证身份） |
| `newPassword` | `string` | ✅ | 新密码，最少8位 |

**流程：**

```
1. 用当前密码重新验证身份 (supabase.auth.signInWithPassword)
2. 验证通过后 supabase.auth.updateUser({ password: newPassword })
```

**错误情况：**

| 错误码 | 说明 |
|--------|------|
| `AUTH_INVALID_CREDENTIALS` | 当前密码错误 |
| `AUTH_SAME_PASSWORD` | 新旧密码相同 |

---

### 2.6 管理员重置学生密码

| 属性 | 值 |
|------|-----|
| **名称** | `adminResetPassword` |
| **用途** | 管理员重置指定学生的密码 |
| **文件** | `lib/actions/admin.ts` |
| **调用方式** | Server Action + Supabase Admin Client (service_role) |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `targetUserId` | `string` | ✅ | 目标学生 UUID |
| `newPassword` | `string` | ✅ | 临时新密码 |

**权限：** 仅 admin

**流程：**

```
1. 验证当前用户是 admin
2. supabaseAdmin.auth.admin.updateUserById(targetUserId, { password: newPassword })
3. supabase.from('students').update({ password_changed_at: null }).eq('id', targetUserId)
   → 设为 NULL，下次登录强制修改密码
```

---

## 3. Student API

### 3.1 获取个人信息

| 属性 | 值 |
|------|-----|
| **名称** | 通过 Server Component 直接查询 |
| **数据来源** | `students` JOIN `profiles` JOIN `roles` |
| **权限** | 已登录 |

**查询方式（Server Component 中）：**

```typescript
// app/(dashboard)/profile/page.tsx
const supabase = createServerClient();
const { data: currentUser } = await getCurrentUser();
const { data: profile } = await supabase
  .from('students')
  .select('*, profiles(*), roles(slug, name)')
  .eq('id', currentUser.id)
  .single();
```

**返回字段：**

```typescript
{
  // students 表
  id: string;
  studentId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isActive: boolean;
  // profiles 表
  profile: {
    nickname: string | null;
    bio: string | null;
    phone: string | null;
    birthday: string | null;
    hometown: string | null;
    hobbies: string[];
    socialLinks: Record<string, string>;
  };
  // roles 表
  role: { slug: string; name: string };
}
```

---

### 3.2 修改个人资料

| 属性 | 值 |
|------|-----|
| **名称** | `updateProfile` |
| **文件** | `lib/actions/student.ts` |
| **调用方式** | Server Action |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `nickname` | `string` | ❌ | 昵称 |
| `bio` | `string` | ❌ | 个人简介 |
| `phone` | `string` | ❌ | 手机号 |
| `birthday` | `string` | ❌ | 生日 (ISO date) |
| `hometown` | `string` | ❌ | 家乡 |
| `hobbies` | `string[]` | ❌ | 爱好标签 |
| `socialLinks` | `Record<string, string>` | ❌ | 社交链接 |

**流程：**

```
1. 获取当前用户
2. supabase.from('profiles').update(input).eq('student_id', userId)
```

**权限：** 仅可修改自己的档案（RLS 保障）

---

### 3.3 上传头像

| 属性 | 值 |
|------|-----|
| **名称** | `uploadAvatar` |
| **文件** | `lib/actions/student.ts` |
| **调用方式** | Server Action |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `file` | `File` | ✅ | 图片文件 (max 2MB, jpg/png/webp) |

**流程：**

```
1. 获取当前用户
2. 验证文件类型 (image/*) 和大小 (≤2MB)
3. supabase.storage.from('avatars').upload(`${userId}/avatar.${ext}`, file, { upsert: true })
4. 获取 public URL
5. supabase.from('students').update({ avatar_url: publicUrl }).eq('id', userId)
6. 返回新头像 URL
```

**Storage 路径：** `avatars/{userId}/avatar.{ext}`

---

### 3.4 获取班级成员列表

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **数据来源** | `students` JOIN `profiles` JOIN `roles` |
| **权限** | 已登录（任何人可查看班级成员） |

**查询方式：**

```typescript
const { data: members } = await supabase
  .from('students')
  .select(`
    id, student_id, name, avatar_url,
    profiles(nickname, bio, hometown, hobbies),
    roles(slug, name)
  `)
  .eq('is_active', true)
  .order('student_id', { ascending: true });
```

**返回数据：** `Member[]`（不含 email、phone 等敏感字段）

---

## 4. Notice API

### 4.1 查看通知列表

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **数据来源** | `notices` JOIN `students` |
| **权限** | 已登录 |

**查询参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `category` | `string` | ❌ | 分类过滤 |
| `page` | `number` | ❌ | 分页，默认1 |
| `pageSize` | `number` | ❌ | 每页条数，默认10 |

**查询方式：**

```typescript
let query = supabase
  .from('notices')
  .select('*, author:students(name, avatar_url)', { count: 'exact' })
  .filter('deleted_at', 'is', null)
  .order('is_pinned', { ascending: false })
  .order('published_at', { ascending: false })
  .range((page - 1) * pageSize, page * pageSize - 1);

// 普通学生只能看到已发布通知
const user = await getCurrentUser();
if (user.role === 'student') {
  query = query.eq('is_published', true);
}
// 班委和管理员可以看到所有

if (category) query = query.eq('category', category);
```

**返回数据：**

```typescript
{
  notices: NoticeWithAuthor[];
  total: number;
  page: number;
  pageSize: number;
}

// NoticeWithAuthor:
{
  id: string;
  title: string;
  content: string;
  summary: string | null;
  category: NoticeCategory;
  isPinned: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  author: {
    name: string;
    avatarUrl: string | null;
  };
  createdAt: string;
}
```

---

### 4.2 查看通知详情

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **权限** | 已登录 |

**查询方式：**

```typescript
const { data: notice } = await supabase
  .from('notices')
  .select('*, author:students(name, avatar_url)')
  .eq('id', noticeId)
  .filter('deleted_at', 'is', null)
  .single();
```

---

### 4.3 创建通知

| 属性 | 值 |
|------|-----|
| **名称** | `createNotice` |
| **文件** | `lib/actions/notice.ts` |
| **调用方式** | Server Action |
| **权限** | class_committee / admin |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `title` | `string` | ✅ | 标题，1-255字符 |
| `content` | `string` | ✅ | 正文（Markdown） |
| `summary` | `string` | ❌ | 摘要 |
| `category` | `NoticeCategory` | ✅ | 分类 |
| `isPinned` | `boolean` | ❌ | 是否置顶，默认 false |
| `publishNow` | `boolean` | ❌ | 是否立即发布，默认 true |

**流程：**

```
1. 权限检查 → 班委/管理员
2. Zod 验证
3. INSERT INTO notices (title, content, summary, category, is_pinned, is_published, published_at, author_id)
4. 如果 publishNow: is_published=true, published_at=now()
5. revalidatePath('/notices')
```

---

### 4.4 修改通知

| 属性 | 值 |
|------|-----|
| **名称** | `updateNotice` |
| **文件** | `lib/actions/notice.ts` |
| **调用方式** | Server Action |
| **权限** | 作者本人 或 admin |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | `string` | ✅ | 通知 ID |
| `title` | `string` | ❌ | 标题 |
| `content` | `string` | ❌ | 正文 |
| `summary` | `string` | ❌ | 摘要 |
| `category` | `NoticeCategory` | ❌ | 分类 |
| `isPinned` | `boolean` | ❌ | 是否置顶 |
| `isPublished` | `boolean` | ❌ | 是否发布 |

**流程：**

```
1. 权限检查 → 作者本人 OR admin
2. UPDATE notices SET ... WHERE id = $id AND (author_id = $userId OR admin)
```

---

### 4.5 删除通知

| 属性 | 值 |
|------|-----|
| **名称** | `deleteNotice` |
| **文件** | `lib/actions/notice.ts` |
| **调用方式** | Server Action |
| **权限** | 作者本人 或 admin |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | `string` | ✅ | 通知 ID |

**实现：** 软删除 — `UPDATE notices SET deleted_at = now() WHERE id = $id`

---

## 5. Course API

### 5.1 查看课程列表

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **数据来源** | `courses` |
| **权限** | 已登录 |

**查询方式：**

```typescript
const { data: courses } = await supabase
  .from('courses')
  .select('*')
  .filter('deleted_at', 'is', null)
  .order('sort_order', { ascending: true })
  .order('name', { ascending: true });
```

---

### 5.2 查看课程详情

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **包含** | 课程信息 + 课件列表 |

**查询方式：**

```typescript
// 课程信息
const { data: course } = await supabase
  .from('courses')
  .select('*')
  .eq('id', courseId)
  .filter('deleted_at', 'is', null)
  .single();

// 课件列表
const { data: courseFiles } = await supabase
  .from('course_files')
  .select('*, uploader:students(name)')
  .eq('course_id', courseId)
  .filter('deleted_at', 'is', null)
  .order('created_at', { ascending: false });
```

---

### 5.3 创建/修改/删除课程

| 属性 | 值 |
|------|-----|
| **名称** | `createCourse` / `updateCourse` / `deleteCourse` |
| **文件** | `lib/actions/course.ts` |
| **权限** | class_committee / admin |

**输入 (createCourse)：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | `string` | ✅ | 课程名称 |
| `code` | `string` | ❌ | 课程编号 |
| `semester` | `string` | ✅ | 学期 |
| `teacher` | `string` | ❌ | 授课教师 |
| `description` | `string` | ❌ | 课程描述 |
| `schedule` | `CourseSchedule` | ❌ | 上课时间 |
| `classroom` | `string` | ❌ | 教室 |
| `credits` | `number` | ❌ | 学分 |
| `courseType` | `string` | ❌ | 课程类型 |
| `color` | `string` | ❌ | 卡片颜色 hex |

**删除：** 软删除 → `UPDATE courses SET deleted_at = now()`

---

### 5.4 上传课件

| 属性 | 值 |
|------|-----|
| **名称** | `uploadCourseFile` |
| **文件** | `lib/actions/course.ts` |
| **调用方式** | Server Action |
| **权限** | class_committee / admin |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `courseId` | `string` | ✅ | 课程 ID |
| `name` | `string` | ✅ | 课件名称 |
| `file` | `File` | ✅ | 文件 (max 50MB) |

**流程：**

```
1. 权限检查
2. 验证文件 (类型、大小)
3. supabase.storage.from('course-files').upload(`${courseId}/${timestamp}_${fileName}`, file)
4. 获取 public URL
5. INSERT INTO course_files (course_id, name, file_url, file_type, file_size, uploaded_by)
6. revalidatePath(`/courses/${courseId}`)
```

---

### 5.5 删除课件

| 属性 | 值 |
|------|-----|
| **名称** | `deleteCourseFile` |
| **文件** | `lib/actions/course.ts` |
| **权限** | 上传者本人 或 admin |

**流程：**

```
1. 权限检查
2. 删除 Storage 文件
3. UPDATE course_files SET deleted_at = now()
```

---

## 6. Resource API

### 6.1 查看资源列表

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **支持** | 分类过滤、标签搜索、排序 |

**查询参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `category` | `ResourceCategory` | 分类过滤 |
| `tags` | `string[]` | 标签过滤（AND） |
| `search` | `string` | 标题搜索 |
| `sortBy` | `'created_at' \| 'download_count'` | 排序 |
| `page` / `pageSize` | `number` | 分页 |

---

### 6.2 上传/删除资源

| 属性 | 值 |
|------|-----|
| **名称** | `uploadResource` / `deleteResource` |
| **文件** | `lib/actions/resource.ts` |
| **权限** | class_committee / admin |

**流程：** 同 Course File，Storage 桶为 `resources`。

**输入 (uploadResource)：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `title` | `string` | ✅ | 标题 |
| `description` | `string` | ❌ | 描述 |
| `category` | `ResourceCategory` | ✅ | 分类 |
| `tags` | `string[]` | ❌ | 标签 |
| `file` | `File` | ❌ | 文件（可为纯文本资源不传文件） |

---

### 6.3 下载计数

调用 `downloadResource` 时：
```sql
UPDATE resources SET download_count = download_count + 1 WHERE id = $id
```

---

## 7. File API (文件中心)

### 7.1 查看文件列表

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **支持** | 文件夹浏览、分类过滤 |

**查询参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `folderPath` | `string` | 文件夹路径，默认 `'/'` |
| `category` | `FileCategory` | 分类过滤 |

---

### 7.2 上传文件

| 属性 | 值 |
|------|-----|
| **名称** | `uploadFile` |
| **文件** | `lib/actions/file.ts` |
| **权限** | class_committee / admin |
| **Storage 桶** | `files` |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `file` | `File` | ✅ | 文件 |
| `name` | `string` | ❌ | 显示名称（默认取原始文件名） |
| `category` | `FileCategory` | ✅ | 分类 |
| `folderPath` | `string` | ❌ | 文件夹路径，默认 `'/'` |

---

### 7.3 文件下载

| 属性 | 值 |
|------|-----|
| **名称** | `GET /api/download/file/[id]` |
| **调用方式** | Route Handler |

**流程：**

```
1. 从 DB 获取 file_url
2. 从 Storage 获取文件
3. 设置 Content-Disposition: attachment; filename="xxx.pdf"
4. 返回文件流
5. 更新 download_count
```

---

### 7.4 删除文件

| 属性 | 值 |
|------|-----|
| **名称** | `deleteFile` |
| **权限** | 上传者本人 或 admin |

**流程：** 删除 Storage 文件 + 软删除 DB 记录。

---

## 8. Album API

### 8.1 查看相册列表

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **数据来源** | `albums` |
| **支持** | 关联活动查询 |

**查询方式：**

```typescript
const { data: albums } = await supabase
  .from('albums')
  .select('*, creator:students(name, avatar_url), activity:activities(title)')
  .filter('deleted_at', 'is', null)
  .eq('is_published', true)
  .order('created_at', { ascending: false });
```

---

### 8.2 查看相册详情（照片列表）

```typescript
const { data: photos } = await supabase
  .from('photos')
  .select('*, uploader:students(name)')
  .eq('album_id', albumId)
  .order('sort_order', { ascending: true })
  .order('created_at', { ascending: false });
```

---

### 8.3 创建相册

| 属性 | 值 |
|------|-----|
| **名称** | `createAlbum` |
| **文件** | `lib/actions/album.ts` |
| **权限** | class_committee / admin |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `title` | `string` | ✅ | 相册名称 |
| `description` | `string` | ❌ | 相册描述 |
| `activityId` | `string` | ❌ | 关联活动 ID（可选） |
| `isPublished` | `boolean` | ❌ | 是否发布 |

---

### 8.4 上传照片

| 属性 | 值 |
|------|-----|
| **名称** | `uploadPhotos` |
| **文件** | `lib/actions/album.ts` |
| **权限** | class_committee / admin |
| **Storage 桶** | `photos` |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `albumId` | `string` | ✅ | 相册 ID |
| `files` | `File[]` | ✅ | 图片文件数组 |
| `titles` | `string[]` | ❌ | 图片标题数组（与 files 一一对应） |

**流程：**

```
1. 权限检查
2. for each file in files:
     a. 压缩并生成缩略图 (可选，建议用 Supabase Image Transformation)
     b. 上传原图到 storage: photos/{albumId}/{uuid}.{ext}
     c. 获取原图 URL + 缩略图 URL
     d. INSERT INTO photos (album_id, title, url, thumbnail_url, file_size, width, height, uploaded_by)
3. 更新 albums.photo_count
4. 如果 albums.cover_photo_url 为空，设置为第一张照片 URL
5. revalidatePath(`/albums/${albumId}`)
```

---

### 8.5 删除照片

| 属性 | 值 |
|------|-----|
| **名称** | `deletePhoto` |
| **权限** | 上传者本人 或 admin |

**流程：**

```
1. 权限检查
2. 删除 Storage 原图 + 缩略图
3. DELETE FROM photos WHERE id = $id (注意：photos 表没有 deleted_at，直接硬删除)
4. 更新 albums.photo_count - 1
```

---

## 9. Activity API

### 9.1 查看活动列表

| 属性 | 值 |
|------|-----|
| **名称** | Server Component 直接查询 |
| **支持** | 状态过滤、时间排序 |

**查询方式：**

```typescript
const { data: activities } = await supabase
  .from('activities')
  .select('*, organizer:students(name, avatar_url), participants:activity_members(count)')
  .filter('deleted_at', 'is', null)
  .order('start_time', { ascending: true });
```

---

### 9.2 查看活动详情

**返回：** 活动信息 + 组织者 + 参与者列表 + 关联相册

```typescript
const { data: activity } = await supabase
  .from('activities')
  .select(`*, 
    organizer:students(name, avatar_url),
    members:activity_members(*, student:students(name, student_id, avatar_url)),
    albums:albums(*)
  `)
  .eq('id', activityId)
  .single();
```

---

### 9.3 创建/修改/删除活动

| 属性 | 值 |
|------|-----|
| **名称** | `createActivity` / `updateActivity` / `deleteActivity` |
| **文件** | `lib/actions/activity.ts` |
| **权限** | class_committee / admin |
| **软删除** | 是 |

**输入 (createActivity)：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `title` | `string` | ✅ | 活动标题 |
| `description` | `string` | ❌ | 活动描述 |
| `location` | `string` | ❌ | 活动地点 |
| `startTime` | `string` | ✅ | 开始时间 ISO |
| `endTime` | `string` | ❌ | 结束时间 ISO |
| `maxParticipants` | `number` | ❌ | 人数上限 |
| `coverImage` | `File` | ❌ | 封面图 |

---

### 9.4 活动报名

| 属性 | 值 |
|------|-----|
| **名称** | `registerForActivity` |
| **文件** | `lib/actions/activity.ts` |
| **权限** | 所有已登录用户（可为自己报名） |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `activityId` | `string` | ✅ | 活动 ID |

**流程：**

```
1. 验证活动状态为 'open'（开放报名）
2. 检查是否已报名（唯一约束）
3. 检查 max_participants 是否已满
4. INSERT INTO activity_members (activity_id, student_id, status: 'registered')
```

**错误：**

| 错误码 | 说明 |
|--------|------|
| `ACTIVITY_NOT_OPEN` | 活动未开放报名 |
| `ALREADY_REGISTERED` | 已报名 |
| `ACTIVITY_FULL` | 报名已满 |

---

### 9.5 取消报名

| 属性 | 值 |
|------|-----|
| **名称** | `cancelRegistration` |
| **权限** | 报名者本人 或 admin |

**流程：**

```
UPDATE activity_members SET status = 'cancelled' WHERE activity_id = $id AND student_id = $userId
-- 或直接 DELETE（取决于业务需求：保留取消记录 vs 彻底删除）
```

---

### 9.6 签到管理（班委操作）

| 属性 | 值 |
|------|-----|
| **名称** | `markAttendance` |
| **文件** | `lib/actions/activity.ts` |
| **权限** | class_committee / admin |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `activityId` | `string` | ✅ | 活动 ID |
| `memberId` | `string` | ✅ | activity_members 记录的 ID |
| `status` | `'attended' \| 'absent'` | ✅ | 签到状态 |

---

## 10. Admin API

### 10.1 学生管理

| 操作 | 函数名 | 权限 | 说明 |
|------|--------|------|------|
| 获取学生列表 | Server Component | admin | 所有学生信息 |
| 导入学生(批量) | `importStudents` | admin | CSV 导入，创建 Auth 账号 |
| 修改学生角色 | `updateStudentRole` | admin | 修改 role_id |
| 禁用/启用学生 | `toggleStudentActive` | admin | 切换 is_active |
| 重置学生密码 | `adminResetPassword` | admin | 见 2.6 节 |
| 删除学生 | `deleteStudent` | admin | 硬删除（谨慎） |

**批量导入流程 (`importStudents`)：**

```
1. 解析 CSV/Excel
2. for each row:
     a. supabaseAdmin.auth.admin.createUser({
          email: `{student_id}@class2502.njue.edu.cn`,
          password: `${student_id}@Njue`,  // 初始密码
          email_confirm: true,
          user_metadata: { student_id, name }
        })
     b. DB trigger handle_new_user() 自动创建 students + profiles
3. 返回成功/失败统计
```

---

### 10.2 角色管理

| 操作 | 函数名 | 权限 |
|------|--------|------|
| 获取角色列表 | Server Component | admin |
| 修改学生角色 | `updateStudentRole` | admin |

---

### 10.3 内容管理（回收站）

| 操作 | 函数名 | 权限 |
|------|--------|------|
| 查看已删除通知 | 查询 `notices` 含 `deleted_at IS NOT NULL` | admin |
| 恢复已删除内容 | `restoreContent(table, id)` | admin |
| 永久删除 | `permanentDelete(table, id)` | admin |

---

### 10.4 系统统计 (Dashboard)

| 统计项 | 查询 |
|--------|------|
| 学生总数 | `SELECT count(*) FROM students WHERE is_active = true` |
| 本周通知数 | `SELECT count(*) FROM notices WHERE created_at > now() - interval '7 days'` |
| 本月活动数 | `SELECT count(*) FROM activities WHERE created_at > now() - interval '30 days'` |
| 文件总数 | `SELECT count(*) FROM files WHERE deleted_at IS NULL` |
| 总下载量 | `SELECT sum(download_count) FROM resources` + `SELECT sum(download_count) FROM files` |

**封装为 Server Action：**

```typescript
// lib/actions/admin.ts
export async function getDashboardStats(): Promise<ActionResult<DashboardStats>> {
  const user = await getCurrentUser();
  if (user.role !== 'admin') return { success: false, error: { code: 'PERMISSION_DENIED', message: '仅管理员可查看' } };
  // 并行查询所有统计
  const [students, notices, activities, files, downloads] = await Promise.all([...]);
  return { success: true, data: { students, notices, activities, files, downloads } };
}
```

---

## 11. Search API

### 11.1 全局搜索

| 属性 | 值 |
|------|-----|
| **名称** | `globalSearch` |
| **文件** | `lib/actions/search.ts` |
| **调用方式** | Server Action（跨表查询不适合单次 Client Query） |
| **权限** | 已登录 |

**输入：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `query` | `string` | ✅ | 搜索关键词，最少2字符 |
| `scope` | `SearchScope[]` | ❌ | 搜索范围，默认全部：`['notices','courses','resources','files','activities']` |
| `limit` | `number` | ❌ | 每种类型最多返回数，默认5 |

**流程：**

```
1. 输入去空白，检查长度 ≥ 2
2. 并行查询所有 scope 内的表：
     notices:     title + content ILIKE %query%
     courses:     name + description ILIKE %query%
     resources:   title + description ILIKE %query%  OR  tags @> ARRAY[query]
     files:       name ILIKE %query%
     activities:  title + description ILIKE %query%
3. 每个表独立过滤 deleted_at IS NULL
4. 通知表额外过滤（学生只能搜已发布）
5. 合并结果返回
```

**查询策略（以 notices 为例）：**

```typescript
const { data: noticeResults } = await supabase
  .from('notices')
  .select('id, title, summary, category, published_at')
  .filter('deleted_at', 'is', null)
  .eq('is_published', true) // 学生只能搜已发布
  .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
  .limit(limit);
```

**返回数据：**

```typescript
{
  success: true,
  data: {
    notices: SearchResult[];
    courses: SearchResult[];
    resources: SearchResult[];
    files: SearchResult[];
    activities: SearchResult[];
  }
}

// SearchResult:
{
  id: string;
  title: string;
  subtitle: string;      // 摘要/描述前100字符
  url: string;            // 跳转链接
  type: string;           // 'notice' | 'course' | 'resource' | 'file' | 'activity'
  matchedAt: string;      // 匹配内容的时间
}
```

---

## 12. API 权限矩阵

### 12.1 按角色 × 操作

| 模块 | 操作 | student | class_committee | admin |
|------|------|---------|-----------------|-------|
| **Auth** | 登录 | ✅ | ✅ | ✅ |
| | 登出 | ✅ | ✅ | ✅ |
| | 修改自己密码 | ✅ | ✅ | ✅ |
| | 重置他人密码 | ❌ | ❌ | ✅ |
| **Student** | 查看个人信息 | ✅ (自己) | ✅ | ✅ |
| | 修改个人资料 | ✅ (自己) | ✅ (自己) | ✅ |
| | 查看班级成员 | ✅ | ✅ | ✅ |
| | 修改他人角色 | ❌ | ❌ | ✅ |
| | 导入学生 | ❌ | ❌ | ✅ |
| **Notice** | 查看列表 | ✅ (已发布) | ✅ (全部) | ✅ |
| | 查看详情 | ✅ (已发布) | ✅ (全部) | ✅ |
| | 创建 | ❌ | ✅ | ✅ |
| | 修改 | ❌ | ✅ (自己的) | ✅ |
| | 删除 | ❌ | ✅ (自己的) | ✅ |
| **Course** | 查看列表/详情 | ✅ | ✅ | ✅ |
| | 管理课程 | ❌ | ✅ | ✅ |
| | 上传课件 | ❌ | ✅ | ✅ |
| | 删除课件 | ❌ | ✅ (自己的) | ✅ |
| **Resource** | 查看/搜索 | ✅ | ✅ | ✅ |
| | 上传 | ❌ | ✅ | ✅ |
| | 修改/删除 | ❌ | ✅ (自己的) | ✅ |
| **Activity** | 查看列表/详情 | ✅ | ✅ | ✅ |
| | 创建/修改/删除 | ❌ | ✅ (自己的) | ✅ |
| | 报名 | ✅ (自己) | ✅ | ✅ |
| | 取消报名 | ✅ (自己) | ✅ | ✅ |
| | 签到管理 | ❌ | ✅ | ✅ |
| **Album** | 查看 | ✅ | ✅ | ✅ |
| | 创建/修改/删除 | ❌ | ✅ (自己的) | ✅ |
| | 上传照片 | ❌ | ✅ | ✅ |
| | 删除照片 | ❌ | ✅ (自己的) | ✅ |
| **File** | 查看/下载 | ✅ | ✅ | ✅ |
| | 上传 | ❌ | ✅ | ✅ |
| | 删除 | ❌ | ✅ (自己的) | ✅ |
| **Search** | 搜索 | ✅ | ✅ | ✅ |
| **Admin** | 仪表板统计 | ❌ | ❌ | ✅ |
| | 学生管理 | ❌ | ❌ | ✅ |
| | 恢复已删除 | ❌ | ❌ | ✅ |

### 12.2 数据库层面 RLS 与 API 层面的关系

API 层面的权限检查是**防御层**，数据库 RLS 是**最后防线**：

```
Client 请求
    │
    ▼
Server Action 权限检查 (getCurrentUser → role check)  ← 第一道防线
    │ 通过
    ▼
Supabase Client Query
    │
    ▼
PostgreSQL RLS Policy                                   ← 最后防线
```

双重保障原则：
- Server Action 层做显式权限检查（用户体验更好的错误提示）
- RLS 层做数据级强制隔离（即使 Action 代码有 bug，数据也不会泄露）

---

## 13. TypeScript 类型定义

### 13.1 API 请求/响应类型 (`types/api.ts`)

```typescript
// ============ 通用类型 ============

/** Server Action 统一返回类型 */
export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: ApiError };

export interface ApiError {
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export type ErrorCode =
  | 'AUTH_REQUIRED'
  | 'AUTH_INVALID_CREDENTIALS'
  | 'AUTH_USER_NOT_FOUND'
  | 'AUTH_USER_INACTIVE'
  | 'AUTH_SAME_PASSWORD'
  | 'AUTH_TOO_MANY_REQUESTS'
  | 'PERMISSION_DENIED'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'DATABASE_ERROR'
  | 'STORAGE_ERROR'
  | 'ACTIVITY_NOT_OPEN'
  | 'ALREADY_REGISTERED'
  | 'ACTIVITY_FULL'
  | 'FILE_TOO_LARGE'
  | 'FILE_TYPE_NOT_ALLOWED';

/** 分页参数 */
export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

/** 分页响应 */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ============ Auth ============

export interface LoginInput {
  studentId: string;
  password: string;
}

export interface LoginSuccessData {
  requiresPasswordChange?: true;
  user?: CurrentUser;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// ============ Current User ============

export interface CurrentUser {
  id: string;
  studentId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'student' | 'class_committee' | 'admin';
  roleName: string;
  permissionLevel: number;
  profile: ProfileData | null;
}

export interface ProfileData {
  nickname: string | null;
  bio: string | null;
  phone: string | null;
  birthday: string | null;
  hometown: string | null;
  hobbies: string[];
  socialLinks: Record<string, string>;
}

// ============ Student ============

export interface UpdateProfileInput {
  nickname?: string;
  bio?: string;
  phone?: string;
  birthday?: string;
  hometown?: string;
  hobbies?: string[];
  socialLinks?: Record<string, string>;
}

export interface MemberInfo {
  id: string;
  studentId: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  roleName: string;
  nickname: string | null;
  bio: string | null;
  hometown: string | null;
  hobbies: string[];
}

// ============ Notice ============

export type NoticeCategory = 'general' | 'urgent' | 'activity' | 'academic' | 'other';

export interface CreateNoticeInput {
  title: string;
  content: string;
  summary?: string;
  category: NoticeCategory;
  isPinned?: boolean;
  publishNow?: boolean;
}

export interface UpdateNoticeInput {
  id: string;
  title?: string;
  content?: string;
  summary?: string;
  category?: NoticeCategory;
  isPinned?: boolean;
  isPublished?: boolean;
}

export interface NoticeWithAuthor {
  id: string;
  title: string;
  content: string;
  summary: string | null;
  category: NoticeCategory;
  isPinned: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  author: {
    name: string;
    avatarUrl: string | null;
  };
  createdAt: string;
}

// ============ Course ============

export type CourseType = '必修' | '选修' | '通识';

export interface CourseSchedule {
  dayOfWeek: number;   // 1-7
  startPeriod: number;  // 1-12
  endPeriod: number;
  weeks: number[];
}

export interface CreateCourseInput {
  name: string;
  code?: string;
  semester: string;
  teacher?: string;
  description?: string;
  schedule?: CourseSchedule;
  classroom?: string;
  credits?: number;
  courseType?: CourseType;
  color?: string;
}

export interface CourseFileInfo {
  id: string;
  name: string;
  fileUrl: string;
  fileType: string;
  fileSize: number | null;
  uploader: { name: string };
  createdAt: string;
}

// ============ Resource ============

export type ResourceCategory = 'exam' | 'note' | 'reference' | 'exercise' | 'other';

export interface CreateResourceInput {
  title: string;
  description?: string;
  category: ResourceCategory;
  tags?: string[];
  file?: File;  // 可选，纯文本资源不传
}

// ============ Activity ============

export type ActivityStatus = 'draft' | 'open' | 'ongoing' | 'ended' | 'cancelled';
export type RegistrationStatus = 'registered' | 'attended' | 'absent' | 'cancelled';

export interface CreateActivityInput {
  title: string;
  description?: string;
  location?: string;
  startTime: string;
  endTime?: string;
  maxParticipants?: number;
  coverImage?: File;
}

export interface ActivityDetail {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startTime: string;
  endTime: string | null;
  coverImageUrl: string | null;
  maxParticipants: number | null;
  status: ActivityStatus;
  organizer: {
    name: string;
    avatarUrl: string | null;
  };
  members: ActivityMemberInfo[];
  albums: AlbumInfo[];
}

export interface ActivityMemberInfo {
  id: string;
  status: RegistrationStatus;
  registeredAt: string;
  student: {
    name: string;
    studentId: string;
    avatarUrl: string | null;
  };
}

// ============ Album ============

export interface AlbumInfo {
  id: string;
  title: string;
  description: string | null;
  coverPhotoUrl: string | null;
  photoCount: number;
  isPublished: boolean;
  activityId: string | null;
  creator: { name: string; avatarUrl: string | null };
  createdAt: string;
}

export interface PhotoInfo {
  id: string;
  albumId: string;
  title: string | null;
  url: string;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  uploadedBy: { name: string };
  takenAt: string | null;
  createdAt: string;
}

export interface CreateAlbumInput {
  title: string;
  description?: string;
  activityId?: string;
  isPublished?: boolean;
}

// ============ File ============

export type FileCategory = 'form' | 'template' | 'reference' | 'other';

export interface UploadFileInput {
  file: File;
  name?: string;
  category: FileCategory;
  folderPath?: string;
}

// ============ Search ============

export type SearchScope = 'notices' | 'courses' | 'resources' | 'files' | 'activities';

export interface SearchInput {
  query: string;
  scope?: SearchScope[];
  limit?: number;
}

export interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  type: SearchScope;
  matchedAt: string;
}

export interface SearchResults {
  notices: SearchResult[];
  courses: SearchResult[];
  resources: SearchResult[];
  files: SearchResult[];
  activities: SearchResult[];
}

// ============ Admin ============

export interface ImportStudentRow {
  studentId: string;
  name: string;
  email: string;
}

export interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: { row: number; studentId: string; error: string }[];
}

export interface DashboardStats {
  totalStudents: number;
  noticesThisWeek: number;
  activitiesThisMonth: number;
  totalFiles: number;
  totalDownloads: number;
}
```

---

## 14. 错误处理规范

### 14.1 统一错误码

| 错误码 | HTTP 等效 | 说明 | 用户提示 |
|--------|-----------|------|----------|
| `AUTH_REQUIRED` | 401 | 未登录 | "请先登录" |
| `AUTH_INVALID_CREDENTIALS` | 401 | 学号或密码错误 | "学号或密码错误，请重试" |
| `AUTH_USER_NOT_FOUND` | 404 | 学号不存在 | "该学号未注册，请联系管理员" |
| `AUTH_USER_INACTIVE` | 403 | 账号被禁用 | "账号已被禁用，请联系管理员" |
| `AUTH_SAME_PASSWORD` | 400 | 新旧密码相同 | "新密码不能与旧密码相同" |
| `AUTH_TOO_MANY_REQUESTS` | 429 | 登录频率过高 | "登录尝试过多，请15分钟后重试" |
| `PERMISSION_DENIED` | 403 | 无权操作 | "您没有权限执行此操作" |
| `NOT_FOUND` | 404 | 资源不存在 | "未找到该内容" |
| `VALIDATION_ERROR` | 400 | 参数验证失败 | 返回具体验证消息 |
| `DATABASE_ERROR` | 500 | 数据库错误 | "服务器错误，请稍后重试" |
| `STORAGE_ERROR` | 500 | 文件存储错误 | "文件上传失败，请重试" |
| `ACTIVITY_NOT_OPEN` | 400 | 活动未开放 | "该活动暂未开放报名" |
| `ALREADY_REGISTERED` | 409 | 已报名 | "您已报名该活动" |
| `ACTIVITY_FULL` | 400 | 名额已满 | "报名人数已满" |
| `FILE_TOO_LARGE` | 413 | 文件过大 | "文件大小超出限制" |
| `FILE_TYPE_NOT_ALLOWED` | 415 | 文件类型不支持 | "不支持该文件类型" |

### 14.2 错误处理模式

**Server Action 层：**

```typescript
// 所有 Server Action 必须 try/catch 并返回结构化错误
try {
  // ... business logic
  return { success: true, data: result };
} catch (error) {
  console.error('[ActionName]', error);
  return {
    success: false,
    error: {
      code: 'DATABASE_ERROR',
      message: '操作失败，请稍后重试',
    },
  };
}
```

**Client Component 层：**

```typescript
// 使用 useTransition / useActionState 处理错误
const [state, action, isPending] = useActionState(createNotice, null);

// 在 JSX 中：
{state?.success === false && (
  <Alert variant="destructive">{state.error.message}</Alert>
)}
```

### 14.3 Zod 验证错误转换

```typescript
function formatZodError(error: ZodError): ApiError {
  const messages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; ');
  return {
    code: 'VALIDATION_ERROR',
    message: messages,
    details: error.errors,
  };
}
```

---

## 15. API 开发规范

### 15.1 文件位置

```
lib/
├── actions/           # 所有 Server Action
│   ├── auth.ts
│   ├── student.ts
│   ├── notice.ts
│   ├── course.ts
│   ├── resource.ts
│   ├── activity.ts
│   ├── album.ts
│   ├── file.ts
│   ├── search.ts
│   └── admin.ts
├── supabase/
│   ├── client.ts      # Browser client (Client Components)
│   ├── server.ts      # Server client (Server Components & Actions)
│   ├── admin.ts       # Service role client (admin-only operations)
│   └── queries.ts     # 通用查询辅助 (soft-delete 过滤)
├── validations/       # Zod Schemas
│   ├── auth.ts
│   ├── notice.ts
│   ├── course.ts
│   ├── resource.ts
│   ├── activity.ts
│   ├── album.ts
│   └── file.ts
├── auth.ts            # getCurrentUser() + 角色获取
└── types/
    ├── index.ts       # 数据库类型 (由 Supabase CLI 生成)
    └── api.ts         # API 请求/响应类型
```

### 15.2 命名规范

| 规范 | 示例 |
|------|------|
| Action 函数：动词 + 名词 | `createNotice`, `updateProfile`, `deleteCourseFile` |
| 查询函数：get + 名词 | `getCurrentUser`, `getDashboardStats` |
| Zod Schema：名词 + Schema | `CreateNoticeSchema`, `UpdateProfileSchema` |
| 文件：名词单数 | `notice.ts`, `activity.ts` |

### 15.3 Server Action 开发清单

每个 Server Action 必须包含：

- [ ] `'use server'` 指令（文件顶部）
- [ ] Zod Schema 定义
- [ ] `getCurrentUser()` 获取当前用户
- [ ] 权限检查（非 RLS 可直接处理的逻辑）
- [ ] 参数验证 (`safeParse`)
- [ ] 业务逻辑 + Supabase 操作
- [ ] `revalidatePath()` 刷新受影响的路由缓存
- [ ] try/catch 错误处理
- [ ] 返回 `ActionResult<T>`

### 15.4 客户端调用规范

```typescript
// Client Component 中调用 Server Action
import { createNotice } from '@/lib/actions/notice';

function NoticeForm() {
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
```

### 15.5 Supabase Client 使用规范

| Client | 使用场景 | 文件 |
|--------|----------|------|
| `createBrowserClient()` | Client Components 中的只读查询 | `lib/supabase/client.ts` |
| `createServerClient()` | Server Components 和 Server Actions | `lib/supabase/server.ts` |
| `createAdminClient()` | 绕过 RLS 的管理操作（service_role） | `lib/supabase/admin.ts` |

**Admin Client 使用限制：**
- 仅用于 `lib/actions/admin.ts`
- 绝不暴露给客户端
- 必须通过 Server Action 封装，不可直接调用

---

## 附录 A：Zod 验证 Schema 汇总

```typescript
// lib/validations/auth.ts
export const LoginSchema = z.object({
  studentId: z.string().regex(/^\d{6}$/, '学号为6位数字'),
  password: z.string().min(8, '密码至少8位'),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, '请输入当前密码'),
  newPassword: z.string()
    .min(8, '密码至少8位')
    .regex(/[a-zA-Z]/, '密码必须包含字母')
    .regex(/[0-9]/, '密码必须包含数字'),
});

// lib/validations/notice.ts
export const CreateNoticeSchema = z.object({
  title: z.string().min(1, '请输入标题').max(255, '标题不超过255字'),
  content: z.string().min(1, '请输入内容'),
  summary: z.string().max(500).optional(),
  category: z.enum(['general', 'urgent', 'activity', 'academic', 'other']),
  isPinned: z.boolean().optional().default(false),
  publishNow: z.boolean().optional().default(true),
});

// lib/validations/course.ts
export const CreateCourseSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().max(50).optional(),
  semester: z.string().min(1),
  teacher: z.string().max(100).optional(),
  description: z.string().optional(),
  classroom: z.string().max(100).optional(),
  credits: z.number().min(0).max(20).optional(),
  courseType: z.enum(['必修', '选修', '通识']).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

// lib/validations/activity.ts
export const CreateActivitySchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  location: z.string().max(255).optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime().optional(),
  maxParticipants: z.number().int().positive().optional(),
});
```

---

> **下一步：** 进入 `04_Design_System.md` — UI 设计规范
