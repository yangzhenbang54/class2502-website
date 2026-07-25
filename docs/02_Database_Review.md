# 02 — Database Review

> 审核日期：2026-07-25
> 审核范围：`00_PRD.md` / `01_Architecture.md` / `02_Database.md`
> 审核结论：**有条件通过，2 项必须修改后可进入 API 设计阶段**

---

## 1. 审核总览

| 审核维度 | 结果 | 问题数 |
|----------|------|--------|
| Supabase Auth 设计 | ⚠️ 通过（需补充） | 2 |
| 权限模型 | ✅ 通过 | 0 |
| 表职责划分 | ✅ 通过 | 0 |
| 相册系统 | ⚠️ 通过（需修改） | 1 |
| 扩展性 | ✅ 通过 | 0 |
| 数据完整性 | ✅ 通过 | 0 |

---

## 2. 发现的问题

### 2.1 必须修改项（阻塞 API 设计）

#### Issue #1 — 相册缺少活动关联

**严重程度：高**

**描述：**

PRD 第十一节原文：

> "班级相册 — 按活动分类。例如：军训、迎新、班会、运动会、春游、毕业"

当前 `albums` 表没有 `activity_id` 字段，无法将相册与活动关联。这意味着"运动会相册"和"运动会活动"是两条独立的数据，割裂了用户体验。

**当前设计：**
```
albums
  ├── title
  ├── description
  ├── created_by
  └── (无活动关联)
```

**修改方案：**

在 `albums` 表中增加可空外键：

```sql
ALTER TABLE public.albums
  ADD COLUMN activity_id uuid REFERENCES public.activities(id) ON DELETE SET NULL;
```

**影响：**
- `albums` 可以选择性绑定到一个活动
- 活动详情页可以直接展示关联相册
- 不绑定活动的相册（如日常随拍）仍然正常工作（NULL 允许）
- 零破坏性变更 — 新增字段，不影响已有数据

---

#### Issue #2 — 首次登录密码修改无追踪机制

**严重程度：高**

**描述：**

PRD 第四节原文：

> "初始密码由管理员统一设置。首次登录必须修改密码。"

当前设计中：
- `students` 表没有字段标记"是否已完成首次密码修改"
- `handle_new_user()` 触发器创建用户时未设置该标记
- 前端无法判断是否应弹出"强制修改密码"页面

Supabase Auth 的 `auth.users` 表虽然有 `last_sign_in_at`，但：
1. 该字段对 `public` schema 不可直接访问（安全限制）
2. 仅靠 `last_sign_in_at IS NULL` 不够可靠（用户可能从未登录，也可能登录了但没改密码）

**修改方案：**

在 `students` 表中增加字段：

```sql
ALTER TABLE public.students
  ADD COLUMN password_changed_at timestamptz;
```

**业务逻辑：**
- `password_changed_at IS NULL` → 首次登录，前端弹出强制修改密码页面
- 学生修改密码成功后 → 应用层更新 `password_changed_at = now()`
- 管理员重置密码时 → 将 `password_changed_at` 设为 `NULL`

**影响：**
- 满足 PRD 的"首次登录强制修改密码"需求
- 管理员重置密码后可要求再次修改
- 不影响 Supabase Auth 自身的密码管理

---

### 2.2 建议优化项（不阻塞，但建议修复）

#### Issue #3 — 学号登录方案需明确文档化

**严重程度：中**

**描述：**

PRD 第四节的登录方式是：

> "账号：学号，例如：2502xxxx"

但 Supabase Auth 的 `signInWithPassword` 方法要求 `email` + `password`。当前 `02_Database.md` 没有明确说明学号如何映射到 Supabase 登录凭证。

**当前设计的隐含假设：**
- `students.student_id` 是 6 位学号（如 `250201`）
- `students.email` 是实际的邮箱地址
- Supabase Auth 的登录 email 需要某种格式

**推荐方案（建议写入 02_Database.md 的 5.3 节）：**

登录机制采用 **"学号邮箱"** 方案：

| 环节 | 实现 |
|------|------|
| 管理员导入学生 | 调用 Supabase Admin API 创建 `auth.users`，email = `{student_id}@class2502.njue.edu.cn` |
| 学生登录 | 在前端登录页输入学号 → 自动拼接为 `{student_id}@class2502.njue.edu.cn` + 密码 |
| 登录体验 | 学生只需输入学号和密码，系统自动处理 email 拼接 |
| 初始密码 | 由管理员统一设置，通过 Supabase Admin API 传递 |
| 忘记密码 | 管理员通过 Admin API 重置 |

**前端伪代码：**
```typescript
// 登录函数
async function login(studentId: string, password: string) {
  const email = `${studentId}@class2502.njue.edu.cn`;
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  // ...
}
```

> 此方案无需修改数据库结构，仅需在文档中明确登录机制。

---

#### Issue #4 — soft-delete 过滤策略归属不明确

**严重程度：低**

**描述：**

当前设计中，`notices`、`courses`、`resources`、`activities`、`albums`、`files` 等表均有 `deleted_at` 字段，但 RLS SELECT 策略没有过滤 `WHERE deleted_at IS NULL`。

**当前策略示例（notices）：**
```sql
CREATE POLICY "Anyone can view published notices"
  ON public.notices FOR SELECT
  USING (is_published = true OR is_committee_or_admin());
-- 缺少: AND deleted_at IS NULL
```

**两种处理方式对比：**

| 方式 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| RLS 层过滤 | 在 USING 子句中加 `AND deleted_at IS NULL` | 数据库级别保证 | 管理员无法查看已删除记录 |
| 应用层过滤 | 所有查询默认加 `.filter('deleted_at', 'is', null)` | 管理员可以看到已删除记录 | 依赖开发者纪律 |

**推荐：采用混合方案**

1. **默认查询**：应用层统一通过 Supabase client 过滤 `deleted_at IS NULL`
2. **管理员后台**：可选择性查看/恢复软删除记录
3. **RLS** 不做 deleted_at 过滤（保留管理员恢复数据的可能性）

**具体实施：**
- 在 `/lib/supabase/queries.ts` 中封装通用查询函数，自动过滤 `deleted_at`
- 管理后台的"回收站"页面不做该过滤

---

#### Issue #5 — students.email 应设为 NOT NULL

**严重程度：低**

**描述：**

当前 `students.email` 设为 `YES NULL`。但 Supabase Auth 创建用户时必须提供 email（或 phone）。为了数据一致性，`email` 应在业务层面始终存在。

**建议：**

```sql
-- 将 email 约束改为 NOT NULL
ALTER TABLE public.students
  ALTER COLUMN email SET NOT NULL;
```

同时，`handle_new_user()` 触发器已从 `auth.users.email` 同步 email，确保一致性。

---

## 3. 逐项审核详情

### 3.1 Supabase Auth 设计

| 检查项 | 状态 | 说明 |
|--------|------|------|
| 学号唯一性 | ✅ | `students.student_id` 有 UNIQUE 约束 + CHECK 格式校验 |
| 密码安全性 | ✅ | 密码完全由 Supabase Auth 管理（bcrypt/scrypt），`students` 表无密码字段 |
| auth.users ↔ students 对应关系 | ✅ | `students.id = auth.users.id`，通过 `handle_new_user()` 触发器自动同步 |
| 用户创建流程 | ✅ | 触发器在 `auth.users` INSERT 时自动创建 `students` + `profiles` 记录 |
| 首次登录强制改密 | ⚠️ | 见 Issue #2，需增加 `password_changed_at` 字段 |
| 明文密码 | ✅ | 数据库任何位置均不存储明文密码 |

**auth.users → students → profiles 关系图：**

```
┌─────────────────────────────────────────────────┐
│ Supabase Auth (系统管理)                          │
│                                                  │
│  auth.users                                      │
│  ├── id (uuid) ──────────────┐                   │
│  ├── email                    │                   │
│  └── encrypted_password       │                   │
│      (bcrypt/scrypt)          │                   │
└───────────────────────────────┼───────────────────┘
                                │ 1:1 (same id)
                                ▼
┌─────────────────────────────────────────────────┐
│ public.students (业务层)                          │
│                                                  │
│  ├── id = auth.users.id ◄──── 主键，一一对应       │
│  ├── student_id (学号, UNIQUE)                    │
│  ├── name                                        │
│  ├── role_id ──────► roles.id                    │
│  └── password_changed_at ◄─── Issue #2 建议新增   │
│         │                                        │
│         │ 1:1 (FK)                               │
│         ▼                                        │
│ public.profiles                                  │
│  ├── student_id → students.id (UNIQUE)           │
│  ├── nickname, bio, phone, birthday, ...         │
│  └── hobbies, social_links                       │
└─────────────────────────────────────────────────┘
```

**结论：Auth 设计整体正确。Issue #2 修复后即可满足 PRD 全部登录需求。**

---

### 3.2 权限模型

| 检查项 | 状态 | 说明 |
|--------|------|------|
| 三级角色覆盖 | ✅ | student / class_committee / admin 完全覆盖 PRD 定义的三种用户 |
| 角色扩展性 | ✅ | `roles` 独立表 + `permission_level` 数值设计，未来可插入新角色 |
| RLS 策略完整性 | ✅ | 全部 12 张表启用 RLS，每张表有完整的 CRUD 策略 |
| 班委权限边界 | ✅ | 班委可管理内容但不可修改他人角色、不可删除他人创建的内容 |
| 管理员权限 | ✅ | 管理员有全表 UPDATE/DELETE 权限 |
| 学生自服务 | ✅ | 学生可修改自己的 students 记录（不可改 role_id）和 profiles |

**权限矩阵验证（对照 PRD 第三、四、十五、十六节）：**

| PRD 需求 | 数据库 RLS 实现 |
|----------|----------------|
| 学生登录 → 查看通知 | notices SELECT: `is_published=true` |
| 班委发布通知 | notices INSERT: `is_committee_or_admin()` |
| 管理员管理学生 | students UPDATE/DELETE: `is_admin()` |
| 学生修改个人资料 | profiles UPDATE: `student_id = auth.uid()` |
| 学生活动报名 | activity_members INSERT: `student_id = auth.uid()` |
| 管理员重置密码 | 通过 Supabase Admin API（非数据库层） |

**结论：权限模型设计完整，无需修改。**

---

### 3.3 表职责检查（course_files / resources / files）

| 表 | 职责 | 数据特征 | 是否重复 |
|----|------|----------|----------|
| `course_files` | 课程课件/实验/作业 | 必须关联 `course_id`，有课程归属 | ✅ 职责独立 |
| `resources` | 学习资源（考证/考研/竞赛） | 不关联课程，有 `tags`、`category`（exam/note/reference/exercise） | ✅ 职责独立 |
| `files` | 通用文件共享 | 不关联课程也不关联学习分类，有 `folder_path` 目录结构 | ✅ 职责独立 |

**三种表的结构差异对比如下——证明它们确实不同：**

```
course_files:
  course_id (FK, NOT NULL)  ← 强制课程归属
  file_type: pdf/ppt/doc    ← 课件格式
  无 tags                   ← 通过课程分类

resources:
  course_id: 无              ← 不归属课程
  category: exam/note/reference/exercise  ← 学习资源分类
  tags: TEXT[]               ← 多标签检索
  download_count             ← 热门资源统计

files:
  course_id: 无              ← 不归属课程
  category: form/template/reference/other  ← 文件管理分类
  folder_path                ← 目录层级
  original_name              ← 保留原始文件名
  file_type: MIME type       ← 通用 MIME
```

**结论：三个文件表职责明确，无冗余。无需合并。**

---

### 3.4 相册系统

| 检查项 | 状态 | 说明 |
|--------|------|------|
| 相册 → 照片层级 | ✅ | `albums` 1:N `photos`，结构完整 |
| 上传者记录 | ✅ | `albums.created_by` + `photos.uploaded_by` 均已记录 |
| 权限控制 | ✅ | RLS 策略允许班委/管理员创建和上传 |
| **活动关联** | ❌ | **缺失 `albums.activity_id`，见 Issue #1** |
| 照片审核 | ⚠️ | 第一版不需要审核机制（封闭班级平台，所有用户实名），见后续说明 |
| 封面图 | ✅ | `albums.cover_photo_url` 可用第一张照片自动填充 |
| 图片元数据 | ✅ | `photos.width` / `photos.height` 已预留 |

**关于照片审核的说明：**

PRD 的要求是封闭班级平台——仅本班学生（~40 人）可登录。所有操作均为实名，上传者通过 `uploaded_by` 可追溯。因此**第一版不需要**审批/审核机制。如果未来需要，可通过以下方式扩展：

- 在 `photos` 表增加 `is_approved` 字段
- 或通过 `albums.is_published` 控制整本相册的可见性（当前已有）

**结论：修复 Issue #1（增加 activity_id）后相册系统通过审核。**

---

### 3.5 扩展性

| 检查项 | 状态 | 说明 |
|--------|------|------|
| 多班级扩展 | ✅ | Section 6.1 已有完整方案：`classes` 表 + `class_id` 外键 + RLS 调整 |
| 学院级平台 | ✅ | Section 6.2 已有方案：`departments` 表 + 新角色 `department_admin` / `teacher` |
| AI 知识库 | ✅ | Section 6.3 已有 `knowledge_chunks` + `ai_chat_history` 表设计，标注为未来版本 |
| pgvector 预留 | ✅ | `knowledge_chunks.embedding vector(1536)` 已预留，索引已注释（需启用 pgvector 扩展） |
| Supabase Storage | ✅ | Section 6.4 已规划 6 个存储桶 |
| 性能扩展 | ✅ | Section 6.5 已给出分阶段扩展建议 |

**扩展路径验证（对照 PRD 第二十二节）：**

| PRD 路线图 | 数据库支持 |
|------------|-----------|
| V2: 活动报名 | `activity_members` 表已就绪 |
| V2: 在线签到 | `activity_members.status` 已包含 `attended`/`absent` |
| V2: AI 课程总结 | `knowledge_chunks` 可存储课程文本用于 RAG |
| V3: 多班级 | `classes` 表方案已设计 |
| V3: 多学院 | `departments` 表方案已设计 |
| V3: AI 学习助手 | `knowledge_chunks` + `ai_chat_history` 已预留 |
| V3: 毕业纪念册 | `albums` + `photos` 已可承载 |

**结论：扩展方案设计完整，第一版无需预建扩展表。**

---

## 4. 审核结论

### 4.1 结论

> **数据库设计有条件通过审核。**

### 4.2 阻塞项（进入 API 设计前必须修改）

| # | 表 | 修改 | 优先级 |
|---|-----|------|--------|
| 1 | `albums` | 增加 `activity_id uuid REFERENCES activities(id) ON DELETE SET NULL` | **必须** |
| 2 | `students` | 增加 `password_changed_at timestamptz` | **必须** |

### 4.3 建议更新 02_Database.md 的内容

| # | 内容 | 优先级 |
|---|------|--------|
| 3 | 在 5.3 节补充"学号邮箱"登录机制说明 | 建议 |
| 4 | 在 4.1 节或附录补充 soft-delete 应用层过滤约定 | 建议 |
| 5 | 将 `students.email` 改为 NOT NULL | 建议 |

### 4.4 无需修改的设计点

以下设计点经过审核，确认无误，可直接进入开发：

- ✅ `roles` 独立表 + `permission_level` 数值设计
- ✅ `students.id` = `auth.users.id` 一一对应关系
- ✅ `handle_new_user()` 触发器自动创建 students + profiles
- ✅ 12 张核心表的字段定义和索引
- ✅ 全部 RLS 策略（48 条策略覆盖三角色 × 四操作 × 12 表）
- ✅ `course_files` / `resources` / `files` 三表独立设计
- ✅ `activity_members` 多对多关系设计
- ✅ 软删除 `deleted_at` 字段设计
- ✅ Supabase Storage 6 桶规划
- ✅ 未来扩展方案（classes / departments / knowledge_chunks）

---

## 5. 修改执行清单

在 `02_Database.md` 中需要同步修改的内容：

### 5.1 修改 albums 表定义（Section 2.10）

在 `created_by` 字段后增加：

```sql
activity_id uuid REFERENCES public.activities(id) ON DELETE SET NULL,
```

### 5.2 修改 students 表定义（Section 2.2）

在 `last_sign_in_at` 字段后增加：

```sql
password_changed_at timestamptz,
```

### 5.3 修改初始化脚本（Section 5.4）

同步以上两处修改到完整建表 SQL。

### 5.4 补充登录机制说明（Section 5.3 后新增 5.4）

说明"学号邮箱"方案（见 Issue #3）。

---

> **审核人：Claude (Database Architect)**
>
> **下一步：修复 Issue #1 和 #2 后，进入 `03_API.md` — API 接口设计**
