# 07 — Security Design

> 版本：v1.0
> 最后更新：2026-07-25
> 适用范围：Class2502 全系统安全设计

---

## 1. Security Philosophy

### 1.1 安全目标

| 目标 | 含义 |
|------|------|
| **机密性 (Confidentiality)** | 学生个人信息仅本人和管理员可见；班级资料仅班级成员可见 |
| **完整性 (Integrity)** | 通知、课程、文件内容不被未授权篡改 |
| **可用性 (Availability)** | 平台稳定运行，不被恶意操作导致服务中断 |
| **可追溯性 (Accountability)** | 关键操作有日志，问题可定位到人 |

### 1.2 数据保护原则

```
数据分级：

Level 1 - 公开数据：通知内容、课程信息、活动信息（班级内部公开）
Level 2 - 内部数据：班级成员姓名、学号、头像（认证用户可见）
Level 3 - 个人数据：手机号、邮箱、生日（仅本人和管理员可见）
Level 4 - 敏感数据：密码哈希（Supabase Auth 管理，任何人不可见明文）
```

### 1.3 最小权限原则

```
每个角色只拥有完成其职责所需的最小权限。

学生：    查看 + 参与（不拥有任何管理权限）
班委：    学生权限 + 内容管理（不拥有用户管理权限）
管理员：  全部权限（仅班长 1-2 人）
```

### 1.4 纵深防御原则

```
攻击者需要突破多层防御才能接触到敏感数据：

Layer 1: HTTPS / TLS — 传输加密
Layer 2: Supabase Auth — 身份认证
Layer 3: Server Action 权限检查 — 应用层授权
Layer 4: RLS Policy — 数据库层行级安全
Layer 5: Database Encryption — 静态数据加密
Layer 6: Backup Encryption — 备份数据加密

任何一层被突破，下一层仍然提供保护。
```

---

## 2. Security Architecture

### 2.1 逐层安全责任

```
┌─────────────────────────────────────────────────────────────┐
│ BROWSER                                                      │
│  - HTTPS 加密传输                                            │
│  - HttpOnly Cookie (Supabase Session)                       │
│  - CSP 限制脚本来源                                          │
│  - ANON_KEY 可公开（受 RLS 限制）                             │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│ NEXT.JS (Vercel Serverless)                                  │
│  - Server Component: 服务端渲染，无客户端数据暴露             │
│  - Server Action:    'use server' 代码不在浏览器运行         │
│  - Route Handler:    仅用于文件下载                          │
│  - Middleware:       Auth 重定向                              │
│  - 输入验证:          Zod Schema 验证所有用户输入             │
│  - 权限检查:          getCurrentUser() + role check           │
│  - 错误处理:          不暴露内部错误信息给客户端              │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│ SUPABASE                                                     │
│  - Auth:     bcrypt/scrypt 密码哈希                          │
│  - RLS:      每张表行级安全策略                               │
│  - Storage:  Bucket 级读写权限                                │
│  - API:      ANON_KEY 仅允许 RLS 过滤后的操作                 │
│  - Admin:    SERVICE_ROLE_KEY 仅在 Server Action 中使用      │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│ POSTGRESQL                                                   │
│  - 静态加密 (TDE，Supabase 默认)                              │
│  - RLS Policy 强制执行                                       │
│  - 外键约束保证引用完整性                                     │
│  - 触发器审计关键操作                                         │
│  - 备份加密存储                                               │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 信任边界

```
┌──────────┐    ┌──────────┐    ┌──────────┐
│ Browser  │────│  Server  │────│  Database│
│  不信任  │    │  半信任   │    │   信任   │
└──────────┘    └──────────┘    └──────────┘
     │               │               │
     │               │               │
 所有用户输入     所有用户输入     仅 Supabase
 必须验证         必须验证         可信连接
                 SERVICE_ROLE
                 绝不暴露给客户端
```

---

## 3. Authentication Security

### 3.1 登录流程安全

```
学生输入: 学号 250201
         密码 ********
               │
               ▼
前端: 拼接 email = "250201@class2502.njue.edu.cn"
               │
               ▼
HTTPS 传输（TLS 1.3 加密）
               │
               ▼
Supabase Auth: signInWithPassword({ email, password })
               │
               ├── 密码验证: bcrypt/scrypt 哈希比对
               │      (明文密码从未离开 TLS 通道，仅 Supabase 服务端可见)
               │
               ├── 失败 → 返回 400 "Invalid login credentials"
               │           前端不区分"学号不存在"和"密码错误"
               │           (防止学号枚举攻击)
               │
               └── 成功 → 签发 JWT (1小时有效期)
                          Set HttpOnly Cookie (session)
               │
               ▼
前端检查: students.password_changed_at
               │
               ├── NULL → 强制跳转修改密码页
               └── 有值 → 进入 Dashboard
```

### 3.2 密码安全

| 维度 | 策略 |
|------|------|
| **存储** | Supabase Auth 管理，bcrypt/scrypt 哈希。数据库任何位置不存明文密码 |
| **传输** | HTTPS TLS 1.3 加密，中间人不可窃听 |
| **最小长度** | 8 位 |
| **复杂度** | 至少包含字母和数字（前端 + Zod 双重验证） |
| **初始密码** | `{学号}@Njue`（唯一且不可预测） |
| **首次登录** | 强制修改密码（`password_changed_at` 机制） |
| **修改密码** | 需验证当前密码（防止 session 被盗后改密） |
| **重置密码** | 管理员通过 Supabase Admin API 重置 → `password_changed_at = NULL` → 再次强制改密 |
| **密码历史** | 不强制（学生用户场景，减少密码疲劳） |
| **登录锁定** | Supabase 默认：连续失败后临时锁定 |

### 3.3 首次登录强制改密

```typescript
// 核心安全逻辑
async function login(studentId: string, password: string) {
  const { data } = await supabase.auth.signInWithPassword({ ... });
  
  if (data.user) {
    const { data: student } = await supabase
      .from('students')
      .select('password_changed_at')
      .eq('id', data.user.id)
      .single();
    
    if (!student?.password_changed_at) {
      // ⚠️ 强制改密前不允许任何其他操作
      // Middleware 检测到此状态 → 所有路由重定向到 /change-password
      return { requiresPasswordChange: true };
    }
  }
}

// 改密成功后
await supabase.auth.updateUser({ password: newPassword });
await supabase.from('students').update({ password_changed_at: new Date().toISOString() }).eq('id', userId);
```

### 3.4 Session 管理

| 维度 | 实现 |
|------|------|
| **Token 类型** | JWT（Supabase 签发） |
| **有效期** | 1 小时（默认） |
| **Refresh** | Supabase 自动 refresh token（14 天有效期） |
| **存储** | HttpOnly Secure SameSite Cookie（浏览器不可 JS 读取） |
| **登出** | `supabase.auth.signOut()` → 服务端销毁 session + 清除 cookie |
| **撤销** | 管理员可通过 Supabase Dashboard 强制下线用户 |

### 3.5 防暴力破解

```
Supabase Auth 内置:
  - IP 级别速率限制
  - 连续失败后增加延迟
  - 不返回用户存在/不存在（统一错误信息）

Server Action 额外:
  - 登录不通过 Server Action（直接 Supabase Client）
  - Server Action 不做 credential 处理
```

---

## 4. Authorization Security

### 4.1 RBAC 模型

```
┌──────────┐
│   roles  │
│          │
│ student  │ ← permission_level: 1
│          │   只能查看和参与
│          │
│ class_   │ ← permission_level: 5
│ committee│   可以管理内容（发布、编辑、删除自己创建的内容）
│          │
│ admin    │ ← permission_level: 10
│          │   全部权限（用户管理、角色管理、内容管理、系统设置）
└──────────┘
```

### 4.2 权限检查流程

```
请求到达 Server Action
        │
        ▼
┌─────────────────┐
│ 1. getCurrent   │  从 cookie 获取 Supabase session
│    User()       │  → supabase.auth.getUser()
│                 │  → 查 students 表获取 role
└────────┬────────┘
         │
         ├── 未登录 → 返回 AUTH_REQUIRED
         │
         ▼
┌─────────────────┐
│ 2. Role Check   │  if (user.role === 'student') → 大多数写操作被拒绝
│                 │  if (user.role === 'class_committee') → 可以管理内容
│                 │  if (user.role === 'admin') → 全部通过
└────────┬────────┘
         │
         ├── 权限不足 → 返回 PERMISSION_DENIED
         │
         ▼
┌─────────────────┐
│ 3. Ownership    │  修改/删除操作额外检查:
│    Check        │  if (record.author_id !== user.id && user.role !== 'admin')
│                 │  → 返回 PERMISSION_DENIED
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 4. Database RLS │  即使应用层权限检查有 bug
│                 │  RLS 作为最后防线强制执行
└─────────────────┘
```

### 4.3 权限提升防护

| 攻击场景 | 防护措施 |
|----------|----------|
| 修改请求参数中的 role | `students` RLS: 用户不可修改自己的 `role_id` 字段 |
| 直接调用 Admin Action | Admin Action 第一步检查 `user.role === 'admin'` |
| 伪造 JWT | Supabase Auth 签名验证，无法伪造 |
| 使用过期 Token | Supabase 自动检查 JWT `exp` 字段 |
| 修改他人创建的内容 | Ownership check: `author_id === user.id \|\| admin` |

---

## 5. Supabase RLS Security

### 5.1 RLS 为什么必须开启

```
没有 RLS:
  客户端 (anon key) → Supabase → 可以读取任何数据
  ⚠️ 即使前端隐藏了管理按钮，懂技术的用户可以直接调用 API

有 RLS:
  客户端 (anon key) → Supabase → RLS 过滤 → 只返回授权数据
  ✅ 即使绕过前端，API 层面仍然安全
```

**RLS 是本项目最重要的安全防线。关闭 RLS 等于公开数据库。**

### 5.2 全部表的 RLS 策略审查

| 表 | SELECT | INSERT | UPDATE | DELETE |
|----|:------:|:------:|:------:|:------:|
| `roles` | 所有人 | 仅 admin | 仅 admin | 仅 admin |
| `students` | 所有人（脱敏） | 触发器自动 | 自己(除role_id) / admin | 仅 admin |
| `profiles` | 所有人 | 自己 | 自己 / admin | 仅 admin |
| `notices` | 已发布 / committee+admin | committee+admin | 作者 / admin | 作者 / admin |
| `courses` | 所有人 | committee+admin | committee+admin | committee+admin |
| `course_files` | 所有人 | committee+admin | — | 上传者 / admin |
| `resources` | 所有人 | committee+admin | 上传者 / admin | 上传者 / admin |
| `activities` | 所有人 | committee+admin | 组织者 / admin | 组织者 / admin |
| `activity_members` | 所有人 | 自己 | committee+admin | 自己 / admin |
| `albums` | 所有人 | committee+admin | 创建者 / admin | 创建者 / admin |
| `photos` | 所有人 | committee+admin | — | 上传者 / admin |
| `files` | 所有人 | committee+admin | 上传者 / admin | 上传者 / admin |

### 5.3 常见 RLS 漏洞与防范

| 漏洞 | ❌ 错误做法 | ✅ 正确做法 |
|------|------------|------------|
| 过度开放 SELECT | `USING (true)` 对所有表 | 通知表：`USING (is_published = true OR is_committee_or_admin())` |
| 忘记约束 UPDATE | `USING (auth.uid() IS NOT NULL)` | `USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND role_id = old_role_id)` |
| 不检查 deleted_at | 软删除记录对所有用户可见 | 应用层 `.filter('deleted_at', 'is', null)` |
| Admin 无限权力 | 无日志 | Admin 操作通过 `lib/actions/admin.ts` → 自动记录日志 |
| 忘记 Storage RLS | Storage bucket 完全公开读写 | 每个 bucket 配置 `auth.role() = 'authenticated'` 写限制 |

### 5.4 RLS 验证方法

```sql
-- 在 Supabase SQL Editor 中模拟不同角色测试

-- 模拟未登录用户
SELECT * FROM notices;  -- 应仅返回 is_published = true 的记录

-- 模拟学生
SET LOCAL role TO authenticated;
SET LOCAL request.jwt.claims TO '{"sub": "<student-uuid>"}';
SELECT * FROM notices;  -- 应仅返回 is_published = true

-- 模拟管理员
SET LOCAL request.jwt.claims TO '{"sub": "<admin-uuid>"}';
SELECT * FROM notices;  -- 应返回所有记录（含草稿）
```

---

## 6. API Security (Server Actions)

### 6.1 安全规则

每个 Server Action 必须遵守：

```
1. 'use server' — 代码仅在服务端执行
2. getCurrentUser() — 第一行即身份验证
3. Zod Schema 验证 — 所有参数经过验证
4. Role Check — 按操作要求检查角色
5. Ownership Check — 修改/删除检查所有权
6. 错误信息脱敏 — 不返回内部错误堆栈
7. revalidatePath — 刷新缓存后返回
```

### 6.2 Rate Limiting（速率限制）

| 操作 | 限制 | 实现 |
|------|------|------|
| 登录 | Supabase Auth 自动限制 | 内置 |
| 创建通知 | 10 次/分钟 | 待实现（V2） |
| 文件上传 | 20 次/小时 | 待实现（V2） |
| API 总量 | Supabase Free 500 req/s | 内置 |

**V1 策略：** 依赖 Supabase 内置限制。班级平台 40 人不会触发限流。

### 6.3 错误信息脱敏

```typescript
// ❌ 错误：暴露内部信息
catch (error) {
  return { success: false, error: { code: 'DATABASE_ERROR', message: error.message } };
  // error.message 可能包含表名、字段名、SQL 片段
}

// ✅ 正确：脱敏后返回
catch (error) {
  console.error('[createNotice]', error);  // 完整错误只记录在服务端日志
  return { success: false, error: { code: 'DATABASE_ERROR', message: '操作失败，请稍后重试' } };
}
```

---

## 7. Input Validation

### 7.1 Zod 验证策略

```typescript
// 所有用户输入必须经过 Zod Schema 验证
// 不信任任何来自客户端的数据

// 文本字段
title: z.string()
  .min(1, '标题不能为空')
  .max(255, '标题不超过255字')
  .trim()                                    // 去首尾空格
  .refine(s => !/<script>/i.test(s), '非法字符'),  // 防 XSS

// 学号
studentId: z.string()
  .regex(/^\d{6}$/, '学号为6位数字'),         // 精确格式

// 邮箱（可选，用于导入）
email: z.string()
  .email('邮箱格式不正确')
  .max(255)
  .optional(),

// 文件（Zod 不直接验证文件，验证元数据）
fileName: z.string()
  .max(255)
  .refine(s => !s.includes('..'), '非法文件名')     // 防路径穿越
  .refine(s => !/[<>:"/\\|?*]/.test(s), '非法字符'), // 防特殊字符

// URL
url: z.string()
  .url('请输入有效链接')
  .refine(u => u.startsWith('https://'), '仅允许 HTTPS 链接'),
```

### 7.2 防 SQL 注入

```
✅ Supabase SDK 使用参数化查询，自动防 SQL 注入：
   supabase.from('students').select('*').eq('id', userId)
   → SELECT * FROM students WHERE id = $1  (参数绑定)

❌ 不拼接 SQL 字符串：
   supabase.rpc('custom_sql_function') 中也不拼接用户输入

✅ Supabase raw SQL 仅在 migration 中使用（不含用户输入）
```

### 7.3 防 XSS

```
✅ React 默认转义所有 JSX 中的文本
✅ Markdown 内容使用 DOMPurify 或类似库清洗
✅ 不使用 dangerouslySetInnerHTML（除非经过 DOMPurify）
✅ Content-Security-Policy 头限制脚本来源
```

---

## 8. File Upload Security

### 8.1 多层防线

```
用户选择文件
    │
    ▼
前端验证 (Layer 1)
  - 文件类型（MIME + 扩展名双重检查）
  - 文件大小
  - 文件数量
    │
    ▼
Server Action 验证 (Layer 2)
  - Zod 验证文件元数据
  - 文件名消毒（去除路径穿越字符）
  - 重复检查
    │
    ▼
Supabase Storage (Layer 3)
  - Bucket 权限限制
  - MIME 类型限制（Bucket 配置）
  - 病毒扫描（V2，见 8.5）
    │
    ▼
数据库记录 (Layer 4)
  - uploaded_by 记录上传者
  - 可追溯
```

### 8.2 各存储桶安全规则

| Bucket | 公开读 | 写权限 | 文件类型白名单 | 大小上限 | 命名规则 |
|--------|:---:|--------|---------------|:---:|------|
| `avatars` | ✅ | Authenticated users | `image/jpeg`, `image/png`, `image/webp` | 2MB | `{userId}/avatar.{ext}` |
| `course-files` | ✅ | committee+admin | pdf, doc, ppt, xls, zip | 50MB | `{courseId}/{timestamp}_{safeName}` |
| `resources` | ✅ | committee+admin | 全部（白名单为主） | 50MB | `{category}/{timestamp}_{safeName}` |
| `photos` | ✅ | committee+admin | `image/jpeg`, `image/png`, `image/webp` | 10MB | `{albumId}/{uuid}.{ext}` |
| `files` | ✅ | committee+admin | 全部 | 50MB | `{folderPath}/{safeName}` |
| `activity-covers` | ✅ | committee+admin | `image/jpeg`, `image/png`, `image/webp` | 5MB | `{activityId}/cover.{ext}` |

### 8.3 文件名安全处理

```typescript
// lib/utils.ts
export function sanitizeFileName(fileName: string): string {
  return fileName
    .replace(/\.\./g, '')           // 防路径穿越
    .replace(/[<>:"/\\|?*\x00]/g, '') // 去除非法字符
    .replace(/\s+/g, '_')           // 空格替换为下划线
    .substring(0, 255);             // 长度限制
}

// 最终路径示例
const safePath = `${bucketPrefix}/${crypto.randomUUID()}.${safeExtension}`;
```

### 8.4 上传限制

| 限制 | 值 | 说明 |
|------|-----|------|
| 单文件最大 | 50MB | Vercel Serverless 函数体限制 |
| 单次批量上传 | 10 张照片 | 相册上传 |
| 头像大小 | 2MB | 由前端裁剪为 200x200 后再上传 |
| 禁止的可执行文件 | `.exe`, `.bat`, `.sh`, `.js`, `.php` | 风险文件类型完全禁止 |

### 8.5 病毒扫描（V2 扩展）

```
V1: 由上传者实名制 + 班级封闭环境保障
V2: 可集成 ClamAV 或 Supabase Edge Function 做上传后扫描
```

---

## 9. Personal Data Protection

### 9.1 字段隐私分级

| 字段 | 隐私级别 | 谁可见 |
|------|:---:|--------|
| `name` (真实姓名) | Level 2 | 认证用户 |
| `student_id` (学号) | Level 2 | 认证用户 |
| `avatar_url` | Level 2 | 认证用户 |
| `nickname` | Level 2 | 认证用户 |
| `bio` | Level 2 | 认证用户 |
| `hometown` | Level 2 | 认证用户 |
| `hobbies` | Level 2 | 认证用户 |
| `role` (身份) | Level 2 | 认证用户 |
| `email` | Level 3 | 仅本人和管理员 |
| `phone` | Level 3 | 仅本人和管理员 |
| `birthday` | Level 3 | 仅本人和管理员 |
| `social_links` | Level 3 | 仅本人和管理员 |
| `password_hash` | Level 4 | 无人可见（Supabase Auth 加密存储） |

### 9.2 API 层面的隐私保护

```typescript
// ✅ 获取班级成员列表 - 不返回敏感字段
const { data: members } = await supabase
  .from('students')
  .select('id, student_id, name, avatar_url, roles(name), profiles(nickname, bio, hometown, hobbies)')
  // ⚠️ 故意不 select email, phone, birthday, social_links

// ✅ 获取本人完整信息 - 可以返回全部字段
const { data: myProfile } = await supabase
  .from('students')
  .select('*, profiles(*)')
  .eq('id', currentUser.id)
  .single();
```

### 9.3 数据删除权

```
学生离班/毕业:
  1. 管理员禁用账号 (is_active = false)
  2. 保留数据 1 年（学术记录可能需要回溯）
  3. 1 年后可申请删除个人数据
  4. 删除时清理: students, profiles, auth.users
  5. 其创建的内容保留（通知、照片等），但 author 显示为 "已毕业成员"
```

---

## 10. Admin Security

### 10.1 管理员账号保护

| 措施 | 说明 |
|------|------|
| **唯一性** | 管理员仅 1-2 人（班长），不随意授权 |
| **强密码** | 管理员密码 ≥ 12 位，含大小写字母、数字、符号 |
| **定期更换** | 每学期建议更换一次 |
| **Session 短** | Admin 操作 30 分钟不活动后需重新验证 |
| **独立账号** | 管理员使用独立 admin 账号，不用学生学号 |

### 10.2 权限提升防护

```typescript
// ✋ 学生试图修改自己的 role_id
// ❌ 被 RLS 阻止
CREATE POLICY "Students can update own record"
  ON public.students FOR UPDATE
  WITH CHECK (id = auth.uid() AND role_id = (SELECT role_id FROM public.students WHERE id = auth.uid()));
  // 🔒 role_id 不可修改

// ✋ 班委试图将自己提升为 admin
// ❌ roles 表仅 admin 可 UPDATE
CREATE POLICY "Only admins can update roles"
  ON public.roles FOR UPDATE
  USING (is_admin());

// ✋ 班委试图修改其他班委的通知
// ❌ Ownership check 阻止
if (notice.author_id !== user.id && user.role !== 'admin') {
  return PERMISSION_DENIED;
}
```

### 10.3 管理员操作审计（建议）

```sql
-- 审计日志表（V2 实现）
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES public.students(id),
  action varchar(100) NOT NULL,        -- 'student.create', 'role.update', 'notice.delete'
  target_table varchar(50),            -- 'students', 'notices', 'roles'
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,   -- 变更详情
  ip_address inet,                     -- 操作 IP
  created_at timestamptz NOT NULL DEFAULT now()
);
```

---

## 11. Frontend Security

### 11.1 XSS 防护

| 防护层 | 机制 |
|--------|------|
| React 自动转义 | JSX 中的文本默认转义 HTML 字符 |
| Markdown 安全渲染 | 通知/活动内容使用 `react-markdown` + `rehype-sanitize` |
| CSP 头 | 限制脚本、样式、图片来源 |
| 无 `dangerouslySetInnerHTML` | 除非内容已通过 DOMPurify 清洗 |
| 无 `eval()` | 永不使用 |

### 11.2 CSRF 防护

```
✅ Next.js Server Action 自动内置 CSRF 保护
✅ Supabase Auth 使用 HttpOnly Cookie，JS 无法读取
✅ SameSite=Strict Cookie 防止跨站请求
```

### 11.3 敏感信息处理

```
❌ 禁止:
  - console.log(user.password)
  - 前端代码中硬编码 SERVICE_ROLE_KEY
  - localStorage 存储敏感数据
  - URL 中携带 token 或密码

✅ 必须:
  - ANON_KEY 可以公开（经过 RLS 限制）
  - 敏感数据仅在 Server Component / Server Action 中处理
  - .env.local 中 SERVICE_ROLE_KEY 绝不暴露
```

### 11.4 环境变量保护

```
NEXT_PUBLIC_* 前缀 → 编译时内联到浏览器代码 → 仅用于可公开的值
无 NEXT_PUBLIC_ 前缀 → 仅服务端可访问 → SERVICE_ROLE_KEY 放这里
```

---

## 12. Backend Security

### 12.1 SERVICE_ROLE_KEY 保护

```
SERVICE_ROLE_KEY 拥有数据库全部权限（绕过 RLS）。

使用限制:
  ✅ 仅 lib/supabase/admin.ts 中引用
  ✅ 仅 lib/actions/admin.ts 中的函数使用 admin client
  ✅ 仅管理员角色可调用 admin actions

禁止:
  ❌ 出现在任何 Client Component 中
  ❌ 出现在 NEXT_PUBLIC_* 环境变量中
  ❌ 打印到日志
  ❌ 传递到前端
  ❌ 出现在 Git 提交中（.env.local 在 .gitignore）
```

### 12.2 数据库权限

```
Supabase 默认:
  - auth.users 表: 仅 Supabase Auth 服务可写
  - public.* 表: schema owner 有全部权限
  - 应用通过 Supabase Client 访问（受 RLS 限制）
  - 数据库密码不暴露给开发者（通过 Supabase API 管理）
```

### 12.3 Migration 安全

```
安全规则:
  - 所有 migration 文件经过 review
  - 不包含硬编码的密码或密钥
  - 不在 migration 中插入生产数据
  - 先推 Staging 验证 → 再推 Production
  - 不修改已有 migration（新建 migration 做变更）
```

---

## 13. Dependency Security

### 13.1 依赖管理

```bash
# 定期检查已知漏洞
npm audit

# 自动 PR（GitHub Dependabot）
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    target-branch: "develop"
```

### 13.2 版本更新策略

| 类型 | 策略 |
|------|------|
| Patch（1.0.x → 1.0.y） | 自动合并（通过 CI 后） |
| Minor（1.x → 1.y） | Review 后合并（每月一次） |
| Major（x.0 → y.0） | 手动评估后升级（每学期一次） |
| `@supabase/supabase-js` | 关注 Changelog，小版本及时更新 |
| `next` | 不追最新版，等 15.x 稳定补丁 |
| `motion` (Framer Motion) | 小版本可自动更新 |

### 13.3 最小依赖原则

```
每个新增依赖必须回答:
  1. 是否已有可替代的内置方案？
  2. 是否活跃维护？（最近 3 个月有更新）
  3. 体积是否合理？
  4. 是否有已知漏洞？

❌ 不需要的依赖:
  - axios (有 fetch)
  - moment (有 Intl.DateTimeFormat / date-fns)
  - lodash 全量 (按需引入或原生替代)
```

---

## 14. Logging & Audit

### 14.1 需要记录的事件

| 事件类型 | 内容 | 级别 |
|----------|------|:---:|
| 登录成功 | 学号 + 时间 + IP | INFO |
| 登录失败 | 学号 + 原因 + IP | WARN |
| 密码修改 | 学号 + 时间 | INFO |
| 管理员操作 | 操作类型 + 目标 + 时间 + IP | **AUDIT** |
| 角色变更 | 谁 → 变更谁的 → 什么角色 | **AUDIT** |
| 学生导入 | 数量 + 操作人 | **AUDIT** |
| 文件删除 | 文件名 + 操作人 | INFO |
| 数据库错误 | 完整错误 + 堆栈 | ERROR |

### 14.2 日志存储

```
V1: Vercel Logs (Server Action console.log → Vercel Dashboard)
     Supabase Logs (Database errors → Supabase Dashboard)

V2: 结构化日志 → audit_logs 表（见 10.3）
     或第三方服务（如 BetterStack / Sentry）
```

### 14.3 日志安全

```
日志中不可包含:
  ❌ 明文密码
  ❌ SERVICE_ROLE_KEY
  ❌ 完整 JWT Token
  ❌ 用户完整联系方式

日志保留:
  安全审计日志: 至少 1 年
  应用错误日志: 30 天
```

---

## 15. Backup Security

### 15.1 备份加密

| 备份类型 | 加密 |
|----------|------|
| Supabase 数据库备份 | 自动加密（TDE + 备份加密） |
| 手动 pg_dump | 不包含密码哈希（`--no-owner --no-privileges`） |
| 代码备份 | GitHub 自动加密传输 |

### 15.2 备份访问控制

```
数据库备份:
  ✅ Supabase Dashboard 需要登录 + 2FA（建议）
  ✅ 手动备份下载到本地需加密存储

恢复权限:
  ✅ 仅管理员可执行恢复操作
  ✅ 恢复前验证备份完整性
```

---

## 16. Incident Response

### 16.1 安全事件处理流程

```
Phase 1: 发现 (Detect)
  - 用户投诉 / 日志异常 / 自动告警
  - 初步判断严重级别

Phase 2: 隔离 (Contain)
  轻微: 禁用相关账号
  严重: 暂停服务 或 限制访问 → 通知用户

Phase 3: 修复 (Fix)
  代码漏洞 → 修复 → 部署 → 验证
  数据泄露 → 确认范围 → 通知受影响用户
  账号被盗 → 重置密码 → 强制下线 → 检查操作历史

Phase 4: 恢复 (Recover)
  从备份恢复数据（如需要）
  恢复正常服务
  持续监控 48 小时

Phase 5: 总结 (Learn)
  根因分析
  改进安全策略
  更新文档
```

### 16.2 常见场景预案

| 场景 | 响应 |
|------|------|
| 学生账号被盗 | 管理员立即重置密码 → 强制下线所有 session → 检查最近操作 |
| 管理员误删数据 | 从软删除恢复（`deleted_at` = NULL） |
| 恶意文件上传 | 删除文件 + 禁用上传者 + 审查其他上传 |
| 发现 RLS 漏洞 | 立即修复 RLS policy → 检查是否有未授权访问 |
| Supabase 服务中断 | 检查 Supabase Status → 通知用户 → 等待恢复 |

---

## 17. Security Checklist

### 17.1 上线前完整安全检查

#### Auth

- [ ] HTTPS 已开启，HTTP → 自动重定向 HTTPS
- [ ] Supabase Auth Site URL 配置为生产域名
- [ ] Supabase Auth Redirect URLs 仅包含生产域名
- [ ] 登录不区分"用户不存在"和"密码错误"（统一错误信息）
- [ ] `password_changed_at` 机制正常（新用户强制改密）
- [ ] 登出正确清除 session

#### RLS

- [ ] 全部 12 张表 `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` 已执行
- [ ] 未登录用户无法读取任何数据
- [ ] 普通学生无法修改他人数据
- [ ] 普通学生无法修改自己的 `role_id`
- [ ] 班委只能修改自己创建的内容
- [ ] 管理员有全部权限

#### Storage

- [ ] 全部 6 个 Storage Bucket 已创建
- [ ] 非认证用户无法上传文件
- [ ] 文件类型白名单已配置
- [ ] 文件大小上限已设置
- [ ] Storage RLS Policy 已启用

#### API

- [ ] 所有 Server Action 包含 `getCurrentUser()`
- [ ] 所有写操作包含角色检查
- [ ] 所有修改/删除操作包含所有权检查
- [ ] 错误信息已脱敏（不返回内部错误）
- [ ] Zod Schema 验证所有输入

#### Admin

- [ ] 管理员账号已创建且密码不是默认值
- [ ] 管理员使用独立 admin 角色
- [ ] SERVICE_ROLE_KEY 仅服务端可访问
- [ ] `.env.local` 在 `.gitignore` 中
- [ ] `.env.example` 中 SERVICE_ROLE_KEY 留空

#### Environment

- [ ] Vercel 生产环境变量正确配置
- [ ] Preview 环境使用独立 Supabase Project
- [ ] 数据库备份已创建
- [ ] `npm audit` 无高危漏洞

#### Data

- [ ] 学生隐私字段（email/phone/birthday）仅本人和管理员可查看
- [ ] 密码无明文存储
- [ ] 密码不在日志中出现

---

## 18. Future Security Upgrade

### 18.1 V2 安全增强

| 增强 | 说明 | 优先级 |
|------|------|--------|
| **操作审计日志** | `audit_logs` 表 + 自动记录管理员操作 | 高 |
| **Rate Limiting** | Server Action 速率限制（Upstash / Vercel WAF） | 中 |
| **2FA** | 管理员账号启用双因素认证（Supabase 支持） | 中 |
| **Supabase WAF** | Web Application Firewall（Supabase Team 以上） | 低 |
| **自动化安全扫描** | CI 中集成 `npm audit` + CodeQL | 中 |

### 18.2 V3 多班级/学院时

| 增强 | 说明 |
|------|------|
| **班级隔离** | `class_id` RLS 策略扩展 |
| **学院管理员角色** | `department_admin` 角色 + 对应 RLS |
| **教师角色** | `teacher` 角色（可管理自己授课班级的课程） |
| **数据导出** | 学生毕业时支持数据导出/迁移 |
| **内容审核** | 发布内容需要管理员审核（`is_approved` 字段） |

---

> **下一步：** 进入 `08_Development_Roadmap.md` — 开发路线图
