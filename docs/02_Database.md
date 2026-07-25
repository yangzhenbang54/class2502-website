# 02 — Database Design

> 版本：v1.0
> 最后更新：2026-07-25
> 数据库：PostgreSQL (via Supabase)

---

## 1. 数据库总体设计

### 1.1 数据库作用

本数据库为「南京财经大学梅西学院金融工程 2502 班数字班级平台」提供全部数据持久化能力，涵盖：

- 用户身份与角色管理
- 通知公告发布与阅读
- 课程信息与课件管理
- 学习资源共享
- 班级活动组织与报名
- 班级相册与照片管理
- 文件中心存储
- 学生扩展档案

### 1.2 数据关系总览

```
roles (1) ────────< (N) students (1) ────────< (N) notices
                         │
                         │ (1)
                         │
                         └───────< (1) profiles
                         │
                         ├───────< (N) resources
                         ├───────< (N) files
                         ├───────< (N) albums ────────< (N) photos
                         ├───────< (N) activities (as organizer)
                         └───────< (N) activity_members (as participant)

students (N) >──────── (N) activities    (via activity_members)

courses (1) ────────< (N) course_files
```

### 1.3 Schema 设计原则

| 原则 | 说明 |
|------|------|
| UUID 主键 | 所有表使用 `uuid` 类型主键，通过 `gen_random_uuid()` 生成 |
| 时间戳审计 | 所有表具备 `created_at`，可变表具备 `updated_at` |
| 软删除 | 关键业务表使用 `deleted_at` 字段实现软删除 |
| RLS 安全 | 所有表启用 Row Level Security，通过 Supabase 策略控制 |
| 外键约束 | 所有关联使用外键约束保证引用完整性 |
| 索引优化 | 对频繁查询字段建立索引 |

### 1.4 Supabase 集成说明

Supabase 自动管理 `auth.users` 表，本项目中的 `students` 表通过 `id` 字段与 `auth.users.id` 一一对应。每次新用户注册（通过 Supabase Auth），触发器自动在 `students` 表中创建对应记录。

---

## 2. 数据表设计

### 2.1 roles — 角色表

用途：定义系统角色及对应权限级别。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `name` | `varchar(50)` | NO | — | 角色名称（唯一） |
| `slug` | `varchar(50)` | NO | — | 角色标识（唯一，如 `student`/`class_committee`/`admin`） |
| `description` | `text` | YES | `NULL` | 角色描述 |
| `permission_level` | `smallint` | NO | `1` | 权限级别：1=学生, 5=班委, 10=管理员 |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |

**索引：**
- `roles_pkey` ON `id` (PRIMARY KEY)
- `roles_slug_key` ON `slug` (UNIQUE)

**初始数据：**

```sql
INSERT INTO roles (name, slug, description, permission_level) VALUES
  ('学生', 'student', '普通班级成员，可查看和参与', 1),
  ('班委', 'class_committee', '班级委员会成员，可管理内容', 5),
  ('管理员', 'admin', '系统管理员，拥有全部权限', 10);
```

---

### 2.2 students — 学生表

用途：核心用户表，与 Supabase Auth 绑定，存储学生基本信息。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | — | 主键，关联 `auth.users.id` |
| `student_id` | `varchar(20)` | NO | — | 学号（唯一，如 `250201`） |
| `name` | `varchar(100)` | NO | — | 真实姓名 |
| `email` | `varchar(255)` | YES | `NULL` | 邮箱地址 |
| `avatar_url` | `text` | YES | `NULL` | 头像 URL（Supabase Storage） |
| `role_id` | `uuid` | NO | — | 角色 ID，FK → `roles.id` |
| `is_active` | `boolean` | NO | `true` | 账号是否激活 |
| `last_sign_in_at` | `timestamptz` | YES | `NULL` | 最后登录时间 |
| `password_changed_at` | `timestamptz` | YES | `NULL` | 首次密码修改时间（NULL=未修改，需强制改密） |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |

**索引：**
- `students_pkey` ON `id` (PRIMARY KEY)
- `students_student_id_key` ON `student_id` (UNIQUE)
- `idx_students_role_id` ON `role_id`
- `idx_students_name` ON `name`

**外键：**
- `students_role_id_fkey`: `role_id` → `roles.id` ON DELETE RESTRICT

**约束：**
- `student_id` 格式：6 位数字字符串（`CHECK (student_id ~ '^\d{6}$')`）

---

### 2.3 profiles — 学生档案表

用途：存储学生扩展个人信息，与 `students` 一对一关系。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `student_id` | `uuid` | NO | — | FK → `students.id`（唯一） |
| `nickname` | `varchar(100)` | YES | `NULL` | 昵称 |
| `bio` | `text` | YES | `NULL` | 个人简介 |
| `phone` | `varchar(20)` | YES | `NULL` | 手机号 |
| `birthday` | `date` | YES | `NULL` | 生日 |
| `hometown` | `varchar(100)` | YES | `NULL` | 家乡 |
| `hobbies` | `text[]` | YES | `NULL` | 爱好标签数组 |
| `social_links` | `jsonb` | YES | `'{}'::jsonb` | 社交链接 JSON |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |

**social_links JSON 结构：**
```json
{
  "wechat": "wxid_xxx",
  "qq": "12345678",
  "github": "https://github.com/xxx"
}
```

**索引：**
- `profiles_pkey` ON `id` (PRIMARY KEY)
- `profiles_student_id_key` ON `student_id` (UNIQUE)

**外键：**
- `profiles_student_id_fkey`: `student_id` → `students.id` ON DELETE CASCADE

---

### 2.4 courses — 课程表

用途：存储学期课程信息。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `name` | `varchar(200)` | NO | — | 课程名称 |
| `code` | `varchar(50)` | YES | `NULL` | 课程编号 |
| `semester` | `varchar(20)` | NO | — | 学期（如 `2025-2026-1`） |
| `teacher` | `varchar(100)` | YES | `NULL` | 授课教师 |
| `description` | `text` | YES | `NULL` | 课程描述 |
| `schedule` | `jsonb` | YES | `'{}'::jsonb` | 上课时间地点 |
| `classroom` | `varchar(100)` | YES | `NULL` | 教室 |
| `credits` | `numeric(3,1)` | YES | `NULL` | 学分 |
| `course_type` | `varchar(50)` | YES | `'必修'` | 课程类型：必修/选修/通识 |
| `color` | `varchar(7)` | YES | `'#3B82F6'` | 课程卡片颜色（hex） |
| `sort_order` | `int` | NO | `0` | 排序权重 |
| `created_by` | `uuid` | YES | `NULL` | 创建者，FK → `students.id` |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |
| `deleted_at` | `timestamptz` | YES | `NULL` | 软删除时间 |

**schedule JSON 结构：**
```json
{
  "day_of_week": 1,
  "start_period": 1,
  "end_period": 3,
  "weeks": [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]
}
```

**索引：**
- `courses_pkey` ON `id` (PRIMARY KEY)
- `idx_courses_semester` ON `semester`
- `idx_courses_created_by` ON `created_by`

---

### 2.5 course_files — 课件表

用途：存储每个课程关联的课件/资料文件。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `course_id` | `uuid` | NO | — | FK → `courses.id` |
| `name` | `varchar(255)` | NO | — | 文件名（显示名称） |
| `file_url` | `text` | NO | — | 文件存储 URL |
| `file_type` | `varchar(50)` | NO | — | 文件类型：`pdf`/`ppt`/`doc`/`xls`/`zip`/`other` |
| `file_size` | `bigint` | YES | `NULL` | 文件大小（字节） |
| `uploaded_by` | `uuid` | YES | `NULL` | 上传者，FK → `students.id` |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |
| `deleted_at` | `timestamptz` | YES | `NULL` | 软删除时间 |

**索引：**
- `course_files_pkey` ON `id` (PRIMARY KEY)
- `idx_course_files_course_id` ON `course_id`

**外键：**
- `course_files_course_id_fkey`: `course_id` → `courses.id` ON DELETE CASCADE
- `course_files_uploaded_by_fkey`: `uploaded_by` → `students.id` ON DELETE SET NULL

---

### 2.6 notices — 通知公告表

用途：班级通知与公告发布。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `title` | `varchar(255)` | NO | — | 公告标题 |
| `content` | `text` | NO | — | 公告正文（支持 Markdown） |
| `summary` | `varchar(500)` | YES | `NULL` | 摘要/简介 |
| `category` | `varchar(50)` | NO | `'general'` | 分类：`general`/`urgent`/`activity`/`academic`/`other` |
| `is_pinned` | `boolean` | NO | `false` | 是否置顶 |
| `is_published` | `boolean` | NO | `false` | 是否已发布 |
| `published_at` | `timestamptz` | YES | `NULL` | 发布时间 |
| `author_id` | `uuid` | NO | — | 作者，FK → `students.id` |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |
| `deleted_at` | `timestamptz` | YES | `NULL` | 软删除时间 |

**索引：**
- `notices_pkey` ON `id` (PRIMARY KEY)
- `idx_notices_author_id` ON `author_id`
- `idx_notices_published_at` ON `published_at` DESC
- `idx_notices_is_pinned` ON `is_pinned`
- `idx_notices_category` ON `category`

**外键：**
- `notices_author_id_fkey`: `author_id` → `students.id` ON DELETE CASCADE

---

### 2.7 resources — 学习资源表

用途：班级共享学习资料、考试资料等。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `title` | `varchar(255)` | NO | — | 资源标题 |
| `description` | `text` | YES | `NULL` | 资源描述 |
| `category` | `varchar(50)` | NO | `'other'` | 分类：`exam`/`note`/`reference`/`exercise`/`other` |
| `file_url` | `text` | YES | `NULL` | 文件 URL（可为纯文本资源） |
| `file_type` | `varchar(50)` | YES | `NULL` | 文件类型 |
| `file_size` | `bigint` | YES | `NULL` | 文件大小（字节） |
| `tags` | `text[]` | YES | `'{}'::text[]` | 标签数组 |
| `download_count` | `int` | NO | `0` | 下载次数 |
| `uploaded_by` | `uuid` | NO | — | 上传者，FK → `students.id` |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |
| `deleted_at` | `timestamptz` | YES | `NULL` | 软删除时间 |

**索引：**
- `resources_pkey` ON `id` (PRIMARY KEY)
- `idx_resources_category` ON `category`
- `idx_resources_uploaded_by` ON `uploaded_by`
- `idx_resources_tags` USING GIN (`tags`)
- `idx_resources_created_at` ON `created_at` DESC

**外键：**
- `resources_uploaded_by_fkey`: `uploaded_by` → `students.id` ON DELETE CASCADE

---

### 2.8 activities — 活动表

用途：班级活动（班会、团建、比赛等）。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `title` | `varchar(255)` | NO | — | 活动标题 |
| `description` | `text` | YES | `NULL` | 活动描述（Markdown） |
| `location` | `varchar(255)` | YES | `NULL` | 活动地点 |
| `start_time` | `timestamptz` | NO | — | 开始时间 |
| `end_time` | `timestamptz` | YES | `NULL` | 结束时间 |
| `cover_image_url` | `text` | YES | `NULL` | 封面图片 URL |
| `max_participants` | `int` | YES | `NULL` | 人数上限（NULL = 不限） |
| `status` | `varchar(20)` | NO | `'draft'` | 状态：`draft`/`open`/`ongoing`/`ended`/`cancelled` |
| `organizer_id` | `uuid` | NO | — | 组织者，FK → `students.id` |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |
| `deleted_at` | `timestamptz` | YES | `NULL` | 软删除时间 |

**索引：**
- `activities_pkey` ON `id` (PRIMARY KEY)
- `idx_activities_status` ON `status`
- `idx_activities_start_time` ON `start_time` DESC
- `idx_activities_organizer_id` ON `organizer_id`

**外键：**
- `activities_organizer_id_fkey`: `organizer_id` → `students.id` ON DELETE CASCADE

---

### 2.9 activity_members — 活动报名表

用途：活动与学生的多对多关系（报名/参与记录）。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `activity_id` | `uuid` | NO | — | FK → `activities.id` |
| `student_id` | `uuid` | NO | — | FK → `students.id` |
| `status` | `varchar(20)` | NO | `'registered'` | 状态：`registered`/`attended`/`absent`/`cancelled` |
| `registered_at` | `timestamptz` | NO | `now()` | 报名时间 |
| `notes` | `text` | YES | `NULL` | 备注 |

**索引：**
- `activity_members_pkey` ON `id` (PRIMARY KEY)
- `activity_members_activity_student_key` ON (`activity_id`, `student_id`) (UNIQUE)
- `idx_activity_members_student_id` ON `student_id`
- `idx_activity_members_status` ON `status`

**外键：**
- `activity_members_activity_id_fkey`: `activity_id` → `activities.id` ON DELETE CASCADE
- `activity_members_student_id_fkey`: `student_id` → `students.id` ON DELETE CASCADE

---

### 2.10 albums — 相册表

用途：班级照片相册集合。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `title` | `varchar(255)` | NO | — | 相册标题 |
| `description` | `text` | YES | `NULL` | 相册描述 |
| `cover_photo_url` | `text` | YES | `NULL` | 封面图 URL（取自第一张照片） |
| `photo_count` | `int` | NO | `0` | 照片数量（冗余计数） |
| `is_published` | `boolean` | NO | `false` | 是否发布 |
| `activity_id` | `uuid` | YES | `NULL` | FK → `activities.id`，关联活动（如运动会相册） |
| `created_by` | `uuid` | NO | — | 创建者，FK → `students.id` |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |
| `deleted_at` | `timestamptz` | YES | `NULL` | 软删除时间 |

**索引：**
- `albums_pkey` ON `id` (PRIMARY KEY)
- `idx_albums_created_at` ON `created_at` DESC
- `idx_albums_created_by` ON `created_by`
- `idx_albums_activity_id` ON `activity_id`

**外键：**
- `albums_created_by_fkey`: `created_by` → `students.id` ON DELETE CASCADE

---

### 2.11 photos — 照片表

用途：相册中的单张照片。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `album_id` | `uuid` | NO | — | FK → `albums.id` |
| `title` | `varchar(255)` | YES | `NULL` | 照片标题/说明 |
| `url` | `text` | NO | — | 原图 URL（Supabase Storage） |
| `thumbnail_url` | `text` | YES | `NULL` | 缩略图 URL |
| `file_size` | `bigint` | YES | `NULL` | 文件大小（字节） |
| `width` | `int` | YES | `NULL` | 图片宽度（px） |
| `height` | `int` | YES | `NULL` | 图片高度（px） |
| `sort_order` | `int` | NO | `0` | 排序权重 |
| `uploaded_by` | `uuid` | NO | — | 上传者，FK → `students.id` |
| `taken_at` | `timestamptz` | YES | `NULL` | 拍摄时间 |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |

**索引：**
- `photos_pkey` ON `id` (PRIMARY KEY)
- `idx_photos_album_id` ON `album_id`
- `idx_photos_uploaded_by` ON `uploaded_by`

**外键：**
- `photos_album_id_fkey`: `album_id` → `albums.id` ON DELETE CASCADE
- `photos_uploaded_by_fkey`: `uploaded_by` → `students.id` ON DELETE CASCADE

---

### 2.12 files — 文件中心表

用途：班级共享文件管理（非课件、非资源类的通用文件）。

| 字段 | 类型 | 可空 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | `uuid` | NO | `gen_random_uuid()` | 主键 |
| `name` | `varchar(255)` | NO | — | 显示名称 |
| `original_name` | `varchar(500)` | NO | — | 原始文件名 |
| `file_url` | `text` | NO | — | 存储 URL |
| `file_type` | `varchar(100)` | NO | — | MIME 类型 |
| `file_size` | `bigint` | NO | — | 文件大小（字节） |
| `category` | `varchar(50)` | NO | `'other'` | 分类：`form`/`template`/`reference`/`other` |
| `folder_path` | `varchar(500)` | YES | `'/'` | 文件夹路径 |
| `uploaded_by` | `uuid` | NO | — | 上传者，FK → `students.id` |
| `download_count` | `int` | NO | `0` | 下载次数 |
| `created_at` | `timestamptz` | NO | `now()` | 创建时间 |
| `updated_at` | `timestamptz` | NO | `now()` | 更新时间 |
| `deleted_at` | `timestamptz` | YES | `NULL` | 软删除时间 |

**索引：**
- `files_pkey` ON `id` (PRIMARY KEY)
- `idx_files_category` ON `category`
- `idx_files_folder_path` ON `folder_path`
- `idx_files_uploaded_by` ON `uploaded_by`

**外键：**
- `files_uploaded_by_fkey`: `uploaded_by` → `students.id` ON DELETE CASCADE

---

## 3. 表关系 ER 设计

### 3.1 一对一关系 (1:1)

| 关系 | 说明 |
|------|------|
| `students` ↔ `profiles` | 每个学生有一份档案，`profiles.student_id` UNIQUE 约束 + FK |

### 3.2 一对多关系 (1:N)

| 主表 | 从表 | 外键字段 | 说明 |
|------|------|----------|------|
| `roles` | `students` | `students.role_id` | 一个角色下有多个学生 |
| `students` | `notices` | `notices.author_id` | 一个学生可发多条公告 |
| `students` | `resources` | `resources.uploaded_by` | 一个学生可上传多个资源 |
| `students` | `files` | `files.uploaded_by` | 一个学生可上传多个文件 |
| `students` | `albums` | `albums.created_by` | 一个学生可创建多个相册 |
| `students` | `photos` | `photos.uploaded_by` | 一个学生可上传多张照片 |
| `students` | `activities` | `activities.organizer_id` | 一个学生可组织多个活动 |
| `students` | `course_files` | `course_files.uploaded_by` | 一个学生可上传多个课件 |
| `courses` | `course_files` | `course_files.course_id` | 一门课程有多个课件 |
| `albums` | `photos` | `photos.album_id` | 一个相册包含多张照片 |
| `activities` | `albums` | `albums.activity_id` | 一个活动可有多个相册（可选关联） |

### 3.3 多对多关系 (N:M)

| 表 A | 表 B | 中间表 | 说明 |
|------|------|--------|------|
| `students` | `activities` | `activity_members` | 学生报名/参加多个活动，一个活动有多个学生 |

### 3.4 ER 图（ASCII）

```
┌──────────┐       ┌──────────────┐       ┌──────────┐
│   roles  │──1:N──│   students   │──1:1──│ profiles │
└──────────┘       └──────┬───────┘       └──────────┘
                          │
          ┌───────────────┼───────────────┬───────────────┬───────────────┐
          │1:N            │1:N            │1:N            │1:N            │1:N
     ┌────┴────┐   ┌──────┴──────┐  ┌─────┴─────┐  ┌─────┴─────┐  ┌─────┴─────┐
     │ notices │   │  resources  │  │   files   │  │  albums   │  │activities │
     └─────────┘   └─────────────┘  └───────────┘  └───┬───────┘  └─────┬─────┘
                                                       │1:N             │
                                                  ┌────┴────┐     ┌─────┴──────────┐
                                                  │  photos │     │activity_members│
                                                  └─────────┘     │   (N:M join)   │
                                                                  └────────────────┘

┌──────────┐
│  courses │──1:N──┌─────────────┐
└──────────┘       │ course_files│
                   └─────────────┘
```

## 4. Supabase RLS 权限设计

| 操作 | student | class_committee | admin |
|------|---------|-----------------|-------|
| **students** | | | |
| 查看自己的信息 | ✅ | ✅ | ✅ |
| 查看他人信息（脱敏） | ✅ | ✅ | ✅ |
| 修改自己的信息 | ✅ | ✅ | ✅ |
| 修改他人信息 | ❌ | ❌ | ✅ |
| 修改他人角色 | ❌ | ❌ | ✅ |
| **profiles** | | | |
| 查看自己的档案 | ✅ | ✅ | ✅ |
| 查看他人档案 | ✅ | ✅ | ✅ |
| 修改自己的档案 | ✅ | ✅ | ✅ |
| 修改他人档案 | ❌ | ❌ | ✅ |
| **notices** | | | |
| 查看已发布公告 | ✅ | ✅ | ✅ |
| 创建公告 | ❌ | ✅ | ✅ |
| 修改公告 | ❌ | ✅（仅自己的） | ✅ |
| 删除公告 | ❌ | ✅（仅自己的） | ✅ |
| **courses** | | | |
| 查看课程 | ✅ | ✅ | ✅ |
| 创建/修改/删除课程 | ❌ | ✅ | ✅ |
| **course_files** | | | |
| 查看课件 | ✅ | ✅ | ✅ |
| 上传课件 | ❌ | ✅ | ✅ |
| 删除课件 | ❌ | ✅（仅自己的） | ✅ |
| **resources** | | | |
| 查看资源 | ✅ | ✅ | ✅ |
| 上传资源 | ❌ | ✅ | ✅ |
| 修改/删除资源 | ❌ | ✅（仅自己的） | ✅ |
| **activities** | | | |
| 查看活动 | ✅ | ✅ | ✅ |
| 创建活动 | ❌ | ✅ | ✅ |
| 修改活动 | ❌ | ✅（仅自己的） | ✅ |
| 删除活动 | ❌ | ✅（仅自己的） | ✅ |
| 报名活动 | ✅（自己） | ✅ | ✅ |
| **albums** | | | |
| 查看相册 | ✅ | ✅ | ✅ |
| 创建相册 | ❌ | ✅ | ✅ |
| 修改/删除相册 | ❌ | ✅（仅自己的） | ✅ |
| **photos** | | | |
| 查看照片 | ✅ | ✅ | ✅ |
| 上传照片 | ❌ | ✅ | ✅ |
| 删除照片 | ❌ | ✅（仅自己的） | ✅ |
| **files** | | | |
| 查看/下载文件 | ✅ | ✅ | ✅ |
| 上传文件 | ❌ | ✅ | ✅ |
| 删除文件 | ❌ | ✅（仅自己的） | ✅ |

### 4.2 RLS 策略 SQL

#### 4.2.1 辅助函数

```sql
-- 获取当前用户角色 slug
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS varchar(50) AS $$
  SELECT r.slug
  FROM public.students s
  JOIN public.roles r ON s.role_id = r.id
  WHERE s.id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 检查当前用户是否是班委或管理员
CREATE OR REPLACE FUNCTION public.is_committee_or_admin()
RETURNS boolean AS $$
  SELECT get_user_role() IN ('class_committee', 'admin');
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 检查当前用户是否是管理员
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
  SELECT get_user_role() = 'admin';
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

#### 4.2.2 students 表策略

```sql
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- 所有人可查看学生列表（用于班级成员展示）
CREATE POLICY "Anyone can view students"
  ON public.students FOR SELECT
  USING (true);

-- 学生只能修改自己的信息（除 role_id 外）
CREATE POLICY "Students can update own record"
  ON public.students FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role_id = (SELECT role_id FROM public.students WHERE id = auth.uid()));

-- 管理员可以修改任何人
CREATE POLICY "Admins can update any student"
  ON public.students FOR UPDATE
  USING (is_admin());

-- 管理员可以删除学生
CREATE POLICY "Admins can delete students"
  ON public.students FOR DELETE
  USING (is_admin());
```

#### 4.2.3 profiles 表策略

```sql
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 所有人可查看档案
CREATE POLICY "Anyone can view profiles"
  ON public.profiles FOR SELECT
  USING (true);

-- 学生只能修改自己的档案
CREATE POLICY "Students can update own profile"
  ON public.profiles FOR UPDATE
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

-- 学生可以创建自己的档案
CREATE POLICY "Students can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (student_id = auth.uid());

-- 管理员可以修改任何档案
CREATE POLICY "Admins can update any profile"
  ON public.profiles FOR UPDATE
  USING (is_admin());
```

#### 4.2.4 notices 表策略

```sql
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

-- 所有人可查看已发布公告
CREATE POLICY "Anyone can view published notices"
  ON public.notices FOR SELECT
  USING (is_published = true OR is_committee_or_admin());

-- 班委和管理员可以创建公告
CREATE POLICY "Committee and admin can create notices"
  ON public.notices FOR INSERT
  WITH CHECK (is_committee_or_admin());

-- 班委可以修改自己创建的公告，管理员可以修改所有
CREATE POLICY "Author or admin can update notices"
  ON public.notices FOR UPDATE
  USING (author_id = auth.uid() OR is_admin());

-- 班委可以删除自己创建的公告，管理员可以删除所有
CREATE POLICY "Author or admin can delete notices"
  ON public.notices FOR DELETE
  USING (author_id = auth.uid() OR is_admin());
```

#### 4.2.5 courses 表策略

```sql
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- 所有人可查看课程
CREATE POLICY "Anyone can view courses"
  ON public.courses FOR SELECT
  USING (true);

-- 班委和管理员可以管理课程
CREATE POLICY "Committee and admin can manage courses"
  ON public.courses FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Committee and admin can update courses"
  ON public.courses FOR UPDATE
  USING (is_committee_or_admin());

CREATE POLICY "Committee and admin can delete courses"
  ON public.courses FOR DELETE
  USING (is_committee_or_admin());
```

#### 4.2.6 course_files 表策略

```sql
ALTER TABLE public.course_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view course files"
  ON public.course_files FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload course files"
  ON public.course_files FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can delete course files"
  ON public.course_files FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());
```

#### 4.2.7 resources 表策略

```sql
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view resources"
  ON public.resources FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload resources"
  ON public.resources FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can update resources"
  ON public.resources FOR UPDATE
  USING (uploaded_by = auth.uid() OR is_admin());

CREATE POLICY "Uploader or admin can delete resources"
  ON public.resources FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());
```

#### 4.2.8 activities 表策略

```sql
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view activities"
  ON public.activities FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can create activities"
  ON public.activities FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Organizer or admin can update activities"
  ON public.activities FOR UPDATE
  USING (organizer_id = auth.uid() OR is_admin());

CREATE POLICY "Organizer or admin can delete activities"
  ON public.activities FOR DELETE
  USING (organizer_id = auth.uid() OR is_admin());
```

#### 4.2.9 activity_members 表策略

```sql
ALTER TABLE public.activity_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view activity members"
  ON public.activity_members FOR SELECT
  USING (true);

-- 学生可以自己报名
CREATE POLICY "Students can register themselves"
  ON public.activity_members FOR INSERT
  WITH CHECK (student_id = auth.uid());

-- 学生可以取消自己的报名
CREATE POLICY "Students can cancel own registration"
  ON public.activity_members FOR DELETE
  USING (student_id = auth.uid());

-- 班委和管理员可以管理报名
CREATE POLICY "Committee and admin can manage registrations"
  ON public.activity_members FOR UPDATE
  USING (is_committee_or_admin());
```

#### 4.2.10 albums 表策略

```sql
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view albums"
  ON public.albums FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can create albums"
  ON public.albums FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Creator or admin can update albums"
  ON public.albums FOR UPDATE
  USING (created_by = auth.uid() OR is_admin());

CREATE POLICY "Creator or admin can delete albums"
  ON public.albums FOR DELETE
  USING (created_by = auth.uid() OR is_admin());
```

#### 4.2.11 photos 表策略

```sql
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view photos"
  ON public.photos FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload photos"
  ON public.photos FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can delete photos"
  ON public.photos FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());
```

#### 4.2.12 files 表策略

```sql
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view files"
  ON public.files FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload files"
  ON public.files FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can update files"
  ON public.files FOR UPDATE
  USING (uploaded_by = auth.uid() OR is_admin());

CREATE POLICY "Uploader or admin can delete files"
  ON public.files FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());
```

### 4.3 soft-delete 过滤约定

所有含 `deleted_at` 字段的表（`courses`、`course_files`、`notices`、`resources`、`activities`、`albums`、`files`），RLS SELECT 策略**不在数据库层过滤** `deleted_at`。

**原因：** 管理员需要在后台"回收站"页面查看和恢复已删除数据。

**应用层约定：**

| 场景 | 过滤方式 |
|------|----------|
| 普通用户所有查询 | 必须添加 `.filter('deleted_at', 'is', null)` |
| 管理员列表页面 | 必须添加 `.filter('deleted_at', 'is', null)` |
| 管理员回收站页面 | 使用 `.not('deleted_at', 'is', null)` 查询已删除记录 |
| 管理员恢复数据 | 将 `deleted_at` 设为 `null` |

**实施方式：** 在 `/lib/supabase/queries.ts` 中封装通用查询辅助函数：

```typescript
// lib/supabase/queries.ts
export function activeQuery(table: string) {
  return supabase.from(table).filter('deleted_at', 'is', null);
}
```

---

## 5. 数据初始化方案

### 5.1 初始管理员创建

通过 Supabase Management API 或 Dashboard 手动创建首个管理员用户，然后在 `students` 表中插入对应记录：

```sql
-- 1. 确保 roles 表已初始化（见 2.1 节）

-- 2. 通过 Supabase Dashboard 创建首个管理员 Auth 用户
--    记录下 auth.users 中的 UUID

-- 3. 插入 students 记录
INSERT INTO public.students (id, student_id, name, email, role_id, is_active)
VALUES (
  '<auth_user_uuid>',
  '000000',
  '系统管理员',
  'admin@njue.edu.cn',
  (SELECT id FROM public.roles WHERE slug = 'admin'),
  true
);

-- 4. 创建管理员档案
INSERT INTO public.profiles (student_id, nickname, bio)
VALUES (
  '<auth_user_uuid>',
  'Admin',
  '系统管理员账号'
);
```

### 5.2 学生批量导入方案

#### 方案 A：SQL 脚本导入（推荐用于首次初始化）

```sql
-- 学生数据通过 Supabase Auth Admin API 批量创建
-- 或使用自定义导入脚本（见 /scripts/import_students.ts）

-- 示例：批量创建学生 Auth 账号 + students 记录
-- 学号范围：250201 ~ 2502XX（金融工程 2502 班）
-- 默认角色：student
-- 初始密码：由系统生成，通过 Supabase Auth 设置
```

#### 方案 B：管理后台批量导入

- 管理员登录后台 → 学生管理 → 批量导入
- 支持 CSV/Excel 上传
- 字段：学号、姓名、邮箱
- 系统自动创建 Auth 账号 + students 记录 + profiles 记录
- 导入结果展示成功/失败明细

#### 导入 CSV 格式：

```csv
student_id,name,email
250201,张三,zhangsan@example.com
250202,李四,lisi@example.com
250203,王五,wangwu@example.com
```

### 5.3 密码策略

| 策略项 | 要求 |
|--------|------|
| 最小长度 | 8 位 |
| 复杂度 | 至少包含字母和数字 |
| 初始密码 | 学号后 6 位 + `@Njue`（首次登录强制修改） |
| 密码存储 | 由 Supabase Auth 加密处理（bcrypt/scrypt） |
| 密码重置 | 通过邮箱验证码重置 |
| 登录锁定 | 连续失败 5 次锁定 15 分钟 |
| 会话有效期 | JWT 默认 1 小时，可通过 Supabase 配置 |

### 5.3.1 学号登录机制（"学号邮箱"方案）

Supabase Auth 的 `signInWithPassword` 方法要求 `email` + `password`。本系统采用 **"学号邮箱"** 映射方案，让学生只需输入学号和密码即可登录。

**映射规则：**

```
学号 250201 → 登录邮箱 250201@class2502.njue.edu.cn
学号 250235 → 登录邮箱 250235@class2502.njue.edu.cn
```

**各环节实现：**

| 环节 | 实现方式 |
|------|----------|
| 管理员导入学生 | 调用 Supabase Admin API 创建 `auth.users`，email = `{student_id}@class2502.njue.edu.cn` |
| 学生登录页面 | 输入框标注"学号"，学生输入 `250201` |
| 前端处理 | `const email = \`${studentId}@class2502.njue.edu.cn\`` |
| Supabase 调用 | `supabase.auth.signInWithPassword({ email, password })` |
| 忘记密码 | 管理员在后台通过 Supabase Admin API 重置密码 |

**前端登录伪代码：**

```typescript
// lib/auth.ts
const AUTH_DOMAIN = '@class2502.njue.edu.cn';

export async function loginWithStudentId(studentId: string, password: string) {
  const email = `${studentId}${AUTH_DOMAIN}`;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (data.user) {
    // 检查是否需要强制修改密码
    const { data: student } = await supabase
      .from('students')
      .select('password_changed_at')
      .eq('id', data.user.id)
      .single();

    if (!student?.password_changed_at) {
      return { requiresPasswordChange: true, user: data.user };
    }
  }

  return { data, error };
}
```

**首次登录流程：**

```
学生输入学号 + 初始密码
        │
        ▼
Supabase Auth 验证通过
        │
        ▼
前端检查 students.password_changed_at
        │
        ├── NULL → 弹出"修改密码"页面（强制）
        │           │
        │           ▼
        │   学生设置新密码 → Supabase Auth 更新密码
        │           │
        │           ▼
        │   应用层更新 students.password_changed_at = now()
        │           │
        │           ▼
        │   进入 Dashboard
        │
        └── 有值 → 直接进入 Dashboard
```



### 5.4 数据库初始化完整脚本

```sql
-- =====================================================
-- 金工2502 数字班级平台 - 数据库初始化脚本
-- 执行环境：Supabase SQL Editor
-- =====================================================

-- 0. 扩展
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. 创建 roles 表并插入数据
CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(50) NOT NULL,
  slug varchar(50) NOT NULL UNIQUE,
  description text,
  permission_level smallint NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.roles (name, slug, description, permission_level) VALUES
  ('学生', 'student', '普通班级成员', 1),
  ('班委', 'class_committee', '班级委员会成员', 5),
  ('管理员', 'admin', '系统管理员', 10)
ON CONFLICT (slug) DO NOTHING;

-- 2. 创建 students 表
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY,
  student_id varchar(20) NOT NULL UNIQUE,
  name varchar(100) NOT NULL,
  email varchar(255),
  avatar_url text,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT true,
  last_sign_in_at timestamptz,
  password_changed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_student_id_format CHECK (student_id ~ '^\d{6}$')
);

-- 3. 创建 profiles 表
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  nickname varchar(100),
  bio text,
  phone varchar(20),
  birthday date,
  hometown varchar(100),
  hobbies text[] DEFAULT '{}'::text[],
  social_links jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. 创建 courses 表
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(200) NOT NULL,
  code varchar(50),
  semester varchar(20) NOT NULL,
  teacher varchar(100),
  description text,
  schedule jsonb DEFAULT '{}'::jsonb,
  classroom varchar(100),
  credits numeric(3,1),
  course_type varchar(50) DEFAULT '必修',
  color varchar(7) DEFAULT '#3B82F6',
  sort_order int NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.students(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 5. 创建 course_files 表
CREATE TABLE IF NOT EXISTS public.course_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  name varchar(255) NOT NULL,
  file_url text NOT NULL,
  file_type varchar(50) NOT NULL,
  file_size bigint,
  uploaded_by uuid REFERENCES public.students(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 6. 创建 notices 表
CREATE TABLE IF NOT EXISTS public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  content text NOT NULL,
  summary varchar(500),
  category varchar(50) NOT NULL DEFAULT 'general',
  is_pinned boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  author_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 7. 创建 resources 表
CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  description text,
  category varchar(50) NOT NULL DEFAULT 'other',
  file_url text,
  file_type varchar(50),
  file_size bigint,
  tags text[] DEFAULT '{}'::text[],
  download_count int NOT NULL DEFAULT 0,
  uploaded_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 8. 创建 activities 表
CREATE TABLE IF NOT EXISTS public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  description text,
  location varchar(255),
  start_time timestamptz NOT NULL,
  end_time timestamptz,
  cover_image_url text,
  max_participants int,
  status varchar(20) NOT NULL DEFAULT 'draft',
  organizer_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 9. 创建 activity_members 表
CREATE TABLE IF NOT EXISTS public.activity_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'registered',
  registered_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  UNIQUE(activity_id, student_id)
);

-- 10. 创建 albums 表
CREATE TABLE IF NOT EXISTS public.albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  description text,
  cover_photo_url text,
  photo_count int NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  activity_id uuid REFERENCES public.activities(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 11. 创建 photos 表
CREATE TABLE IF NOT EXISTS public.photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  title varchar(255),
  url text NOT NULL,
  thumbnail_url text,
  file_size bigint,
  width int,
  height int,
  sort_order int NOT NULL DEFAULT 0,
  uploaded_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  taken_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 12. 创建 files 表
CREATE TABLE IF NOT EXISTS public.files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  original_name varchar(500) NOT NULL,
  file_url text NOT NULL,
  file_type varchar(100) NOT NULL,
  file_size bigint NOT NULL,
  category varchar(50) NOT NULL DEFAULT 'other',
  folder_path varchar(500) DEFAULT '/',
  uploaded_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  download_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 13. 创建索引 (已在表定义中的 PRIMARY KEY 和 UNIQUE 约束无需重复)
CREATE INDEX IF NOT EXISTS idx_students_role_id ON public.students(role_id);
CREATE INDEX IF NOT EXISTS idx_students_name ON public.students(name);
CREATE INDEX IF NOT EXISTS idx_courses_semester ON public.courses(semester);
CREATE INDEX IF NOT EXISTS idx_courses_created_by ON public.courses(created_by);
CREATE INDEX IF NOT EXISTS idx_course_files_course_id ON public.course_files(course_id);
CREATE INDEX IF NOT EXISTS idx_notices_author_id ON public.notices(author_id);
CREATE INDEX IF NOT EXISTS idx_notices_published_at ON public.notices(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_notices_is_pinned ON public.notices(is_pinned);
CREATE INDEX IF NOT EXISTS idx_notices_category ON public.notices(category);
CREATE INDEX IF NOT EXISTS idx_resources_category ON public.resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_uploaded_by ON public.resources(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_resources_tags ON public.resources USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_resources_created_at ON public.resources(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activities_status ON public.activities(status);
CREATE INDEX IF NOT EXISTS idx_activities_start_time ON public.activities(start_time DESC);
CREATE INDEX IF NOT EXISTS idx_activities_organizer_id ON public.activities(organizer_id);
CREATE INDEX IF NOT EXISTS idx_activity_members_student_id ON public.activity_members(student_id);
CREATE INDEX IF NOT EXISTS idx_activity_members_status ON public.activity_members(status);
CREATE INDEX IF NOT EXISTS idx_albums_created_at ON public.albums(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_albums_created_by ON public.albums(created_by);
CREATE INDEX IF NOT EXISTS idx_albums_activity_id ON public.albums(activity_id);
CREATE INDEX IF NOT EXISTS idx_photos_album_id ON public.photos(album_id);
CREATE INDEX IF NOT EXISTS idx_photos_uploaded_by ON public.photos(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_files_category ON public.files(category);
CREATE INDEX IF NOT EXISTS idx_files_folder_path ON public.files(folder_path);
CREATE INDEX IF NOT EXISTS idx_files_uploaded_by ON public.files(uploaded_by);

-- 14. 创建 updated_at 自动更新触发器
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为所有含 updated_at 字段的表添加触发器
DO $$
DECLARE
  t text;
BEGIN
  FOR t IN
    SELECT table_name
    FROM information_schema.columns
    WHERE column_name = 'updated_at' AND table_schema = 'public'
  LOOP
    EXECUTE format('
      DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;
      CREATE TRIGGER trg_%I_updated_at
        BEFORE UPDATE ON public.%I
        FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
    ', t, t, t, t);
  END LOOP;
END;
$$;

-- 15. 创建 auth.users → public.students 自动同步函数
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.students (id, student_id, name, email, role_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'student_id', '000000'),
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    (SELECT id FROM public.roles WHERE slug = 'student' LIMIT 1)
  );

  INSERT INTO public.profiles (student_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 创建触发器（在 Supabase Auth 用户创建后自动同步到 students 表）
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 16. RLS 辅助函数（见 4.2.1 节）
-- 17. RLS 策略（见 4.2.2-4.2.12 节，依次执行）
```

---

## 6. 数据库扩展方案

### 6.1 多班级扩展

当平台从一个班级扩展到多个班级时：

#### 新增表：`classes`

```sql
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(200) NOT NULL,               -- 如 "金融工程2502班"
  code varchar(50) NOT NULL UNIQUE,          -- 如 "FE2502"
  department varchar(200),                   -- 院系
  major varchar(200),                        -- 专业
  grade int NOT NULL,                        -- 年级（入学年份，如 2025）
  class_number int NOT NULL DEFAULT 1,       -- 班级序号
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

#### 修改表：`students`

```sql
ALTER TABLE public.students
  ADD COLUMN class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL;
```

#### 修改表：`courses`、`notices`、`activities`、`albums`、`files`

```sql
-- 为需要按班级隔离的表添加 class_id
ALTER TABLE public.courses ADD COLUMN class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE;
ALTER TABLE public.notices ADD COLUMN class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE;
ALTER TABLE public.activities ADD COLUMN class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE;
ALTER TABLE public.albums ADD COLUMN class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE;
ALTER TABLE public.files ADD COLUMN class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE;
```

#### RLS 策略调整

```sql
-- 多班级模式下，用户只能看到自己班级的数据
-- 使用 class_id 过滤，辅助函数修改为：
CREATE OR REPLACE FUNCTION public.get_user_class_id()
RETURNS uuid AS $$
  SELECT class_id FROM public.students WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- SELECT 策略示例：
CREATE POLICY "Users can view own class data"
  ON public.notices FOR SELECT
  USING (class_id = get_user_class_id() OR is_committee_or_admin());
```

### 6.2 学院级平台扩展

当需要从班级级扩展到学院级：

#### 新增表：`departments`

```sql
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(200) NOT NULL,               -- 如 "梅西学院"
  code varchar(50) NOT NULL UNIQUE,         -- 如 "Meisi"
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

#### 角色扩展

```sql
-- 在 roles 表中新增角色
INSERT INTO public.roles (name, slug, description, permission_level) VALUES
  ('学院管理员', 'department_admin', '学院级管理员，管理本学院所有班级', 8),
  ('教师', 'teacher', '授课教师，可管理课程和资源', 6);
```

#### 修改 `classes` 表

```sql
ALTER TABLE public.classes
  ADD COLUMN department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE;
```

### 6.3 AI 知识库扩展

为支持 AI 智能问答、知识检索等功能：

#### 新增表：`knowledge_chunks`

```sql
CREATE TABLE public.knowledge_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type varchar(50) NOT NULL,          -- 'notice'/'resource'/'course_file'/'manual'
  source_id uuid,                            -- 关联源数据 ID
  content text NOT NULL,                     -- 原始文本内容
  embedding vector(1536),                    -- OpenAI text-embedding-3-small 向量
  metadata jsonb DEFAULT '{}'::jsonb,        -- 元数据
  created_at timestamptz NOT NULL DEFAULT now()
);

-- pgvector 索引（需要先启用 pgvector 扩展）
-- CREATE INDEX idx_knowledge_chunks_embedding ON public.knowledge_chunks
--   USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

#### 新增表：`ai_chat_history`

```sql
CREATE TABLE public.ai_chat_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  role varchar(20) NOT NULL,                 -- 'user' / 'assistant'
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_chat_history_student_id ON public.ai_chat_history(student_id);
CREATE INDEX idx_ai_chat_history_created_at ON public.ai_chat_history(student_id, created_at);
```

### 6.4 存储桶规划 (Supabase Storage)

| 存储桶名称 | 用途 | 公开访问 | 文件类型限制 |
|------------|------|----------|-------------|
| `avatars` | 用户头像 | 是 | `image/*` |
| `course-files` | 课程课件 | 是（读） | `pdf,ppt,pptx,doc,docx,xls,xlsx,zip` |
| `resources` | 学习资源 | 是（读） | 全部 |
| `photos` | 相册照片 | 是（读） | `image/*` |
| `files` | 文件中心 | 是（读） | 全部 |
| `activity-covers` | 活动封面 | 是 | `image/*` |

### 6.5 性能扩展建议

| 阶段 | 措施 | 触发条件 |
|------|------|----------|
| 初期 | 单表查询 + 基础索引 | 当前阶段 |
| 中期 | 物化视图（通知统计、活动统计） | 单表 > 10万行 |
| 中期 | 读写分离（Supabase Read Replicas） | 并发 > 100 |
| 后期 | 表分区（按 class_id 或 semester） | 单表 > 100万行 |
| 后期 | Redis 缓存层（常用查询结果） | 响应时间 > 500ms |

---

## 附录 A：TypeScript 类型定义参考

以下类型定义将用于 `/lib/database.types.ts`：

```typescript
// 数据库枚举类型
export type RoleSlug = 'student' | 'class_committee' | 'admin';
export type NoticeCategory = 'general' | 'urgent' | 'activity' | 'academic' | 'other';
export type ResourceCategory = 'exam' | 'note' | 'reference' | 'exercise' | 'other';
export type ActivityStatus = 'draft' | 'open' | 'ongoing' | 'ended' | 'cancelled';
export type RegistrationStatus = 'registered' | 'attended' | 'absent' | 'cancelled';
export type FileCategory = 'form' | 'template' | 'reference' | 'other';

// 表类型
export interface Student {
  id: string;
  student_id: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
  role_id: string;
  is_active: boolean;
  last_sign_in_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  student_id: string;
  nickname: string | null;
  bio: string | null;
  phone: string | null;
  birthday: string | null;
  hometown: string | null;
  hobbies: string[];
  social_links: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  name: string;
  code: string | null;
  semester: string;
  teacher: string | null;
  description: string | null;
  schedule: CourseSchedule;
  classroom: string | null;
  credits: number | null;
  course_type: string;
  color: string;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CourseSchedule {
  day_of_week: number;
  start_period: number;
  end_period: number;
  weeks: number[];
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  summary: string | null;
  category: NoticeCategory;
  is_pinned: boolean;
  is_published: boolean;
  published_at: string | null;
  author_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Activity {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  start_time: string;
  end_time: string | null;
  cover_image_url: string | null;
  max_participants: number | null;
  status: ActivityStatus;
  organizer_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Album {
  id: string;
  title: string;
  description: string | null;
  cover_photo_url: string | null;
  photo_count: number;
  is_published: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Photo {
  id: string;
  album_id: string;
  title: string | null;
  url: string;
  thumbnail_url: string | null;
  file_size: number | null;
  width: number | null;
  height: number | null;
  sort_order: number;
  uploaded_by: string;
  taken_at: string | null;
  created_at: string;
}
```

---

## 附录 B：数据库迁移文件命名规范

```
supabase/migrations/
├── 20260725000001_create_roles.sql
├── 20260725000002_create_students.sql
├── 20260725000003_create_profiles.sql
├── 20260725000004_create_courses.sql
├── 20260725000005_create_course_files.sql
├── 20260725000006_create_notices.sql
├── 20260725000007_create_resources.sql
├── 20260725000008_create_activities.sql
├── 20260725000009_create_activity_members.sql
├── 20260725000010_create_albums.sql
├── 20260725000011_create_photos.sql
├── 20260725000012_create_files.sql
├── 20260725000013_create_indexes.sql
├── 20260725000014_create_triggers.sql
├── 20260725000015_create_rls_policies.sql
└── 20260725000016_seed_roles.sql
```

---

> **下一步：** 进入 `03_API.md` — API 接口设计
