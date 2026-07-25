# Class2502 数字班级平台
# 系统架构设计文档（Architecture）

Version: 1.0

Project: NJUE Finance Engineering 2502 Digital Class Platform

---

# 1. 系统概述

Class2502 是一个面向南京财经大学梅西学院金融工程2502班的数字化班级管理平台。

系统目标：

- 集中管理班级信息
- 提供学习资源共享
- 提升班级管理效率
- 保存大学四年班级记忆

系统采用现代 Web 应用架构：

Frontend:

Next.js

Backend:

Supabase

Database:

PostgreSQL

Deployment:

Vercel

---

# 2. 总体架构

系统采用前后端分离架构。


用户

↓

Next.js Frontend

↓

Server Actions / API Routes

↓

Supabase

↓

PostgreSQL Database


文件：

↓

Supabase Storage


认证：

↓

Supabase Auth


---

# 3. 技术架构


## 前端

Framework:

Next.js 15


语言：

TypeScript


UI:

shadcn/ui


样式：

Tailwind CSS


动画：

Framer Motion


图标：

Lucide React


---

## 后端

Backend:

Supabase


功能：

- Authentication
- Database
- Storage
- Row Level Security


---

## 部署

Platform:

Vercel


代码管理：

GitHub


---

# 4. 项目目录结构


Class2502/


app/

├── page.tsx

├── login/

│   └── page.tsx

├── dashboard/

│   └── page.tsx

├── notices/

│   └── page.tsx

├── courses/

│   └── page.tsx

├── members/

│   └── page.tsx

├── albums/

│   └── page.tsx

├── activities/

│   └── page.tsx

├── files/

│   └── page.tsx

├── profile/

│   └── page.tsx

└── admin/

    └── page.tsx



components/


├── ui/

│   └── shadcn components


├── layout/

│   ├── Navbar.tsx

│   ├── Sidebar.tsx

│   └── Footer.tsx


├── common/

│   ├── Card.tsx

│   ├── Search.tsx

│   └── EmptyState.tsx


├── dashboard/

│   ├── NoticeCard.tsx

│   ├── CourseCard.tsx

│   └── CountdownCard.tsx



lib/


├── supabase/

│   ├── client.ts

│   └── server.ts


├── utils.ts


types/


├── student.ts

├── course.ts

├── notice.ts

└── activity.ts



hooks/


├── useAuth.ts

├── useStudent.ts

└── useSearch.ts


---

# 5. 页面架构


## 未登录状态


访问：

/


显示：

Landing Page


功能：

- 班级介绍
- 登录入口


↓

登录


---

## 登录后


进入：

/dashboard


Dashboard 是核心入口。


---

# 6. 路由设计


/


首页


/login


登录页面


/dashboard


学生主页


/notices


通知中心


/courses


课程中心


/resources


学习资源


/members


班级成员


/albums


班级相册


/activities


活动中心


/files


文件中心


/profile


个人中心


/admin


后台管理


---

# 7. 权限架构


系统拥有三种角色：


## Student


普通学生


权限：

查看所有公开内容

修改个人资料

参加活动


---

## Class Committee


班委


权限：

Student权限

+

发布通知

上传资料

管理活动


---

## Admin


班长


权限：

全部权限

用户管理

权限管理

系统设置


---

# 8. 权限流程


用户登录

↓

验证身份

↓

获取 role

↓

生成权限

↓

进入对应页面



例如：

student

↓

/dashboard


admin

↓

/admin/dashboard


---

# 9. 核心组件设计


## Layout


所有页面共享。


包含：

Navbar

Sidebar

Main Content



---

## Navbar


功能：

Logo

搜索

通知

头像

退出登录



---

## Sidebar


导航：

Dashboard

课程

资源

活动

相册

成员

后台



---

## Card组件


所有信息展示统一使用。


例如：

NoticeCard

CourseCard

ActivityCard



---

# 10. 数据流设计


页面

↓

Server Component

↓

Supabase Query

↓

Database


提交数据：


Form

↓

Server Action

↓

Supabase

↓

Database


---

# 11. 文件管理架构


图片：

Supabase Storage


路径：

avatars/

albums/

resources/


例如：


albums/

2025_orientation/

001.jpg



---

# 12. 搜索架构


全局搜索：

搜索范围：

- 通知
- 课程
- 文件
- 资源
- 活动


搜索流程：


Input

↓

Search API

↓

PostgreSQL Full Text Search

↓

Result


---

# 13. UI设计原则


整体：

Apple + Linear 风格


原则：

- 简洁
- 高留白
- 卡片化
- 微动画


禁止：

- 复杂渐变
- 大面积颜色
- 花哨动画


---

# 14. 开发原则


所有代码必须：

1. 使用 TypeScript

2. 使用 App Router

3. 使用 Server Component 优先

4. 使用 Supabase 获取数据

5. 使用 shadcn/ui

6. 组件必须可复用

7. 禁止 any

8. 禁止重复代码


---

# 15. MVP开发顺序


Phase 1:

项目初始化

↓

Phase 2:

Supabase连接

↓

Phase 3:

登录系统

↓

Phase 4:

Dashboard

↓

Phase 5:

通知模块

↓

Phase 6:

课程模块

↓

Phase 7:

文件模块

↓

Phase 8:

成员模块

↓

Phase 9:

后台管理


---

# 16. Claude Code执行原则


Claude Code 每次只执行一个 Task。


修改代码前：

必须检查已有结构。


禁止：

- 重构整个项目
- 删除已有功能
- 修改无关文件


完成任务后必须输出：

1. 修改文件列表

2. 新增文件列表

3. 修改原因

4. 测试结果

