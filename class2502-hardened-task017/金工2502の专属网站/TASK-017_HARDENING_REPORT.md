# TASK-017 云端联调加固报告

## 完成内容

- 新增 `20260726000008_release_hardening.sql`
  - 学号统一为 10 位。
  - Auth trigger 强制校验 `student_id` metadata。
  - SECURITY DEFINER 函数固定 `search_path`。
  - 角色判断只认可启用账号。
  - `students` / `profiles` 私密行只允许本人或管理员读取。
  - `member_directory` 仅暴露公开字段。
  - 已删除、草稿、未发布内容增加数据库层可见性约束。
  - 明确配置 `anon` / `authenticated` Data API 权限。
  - 自动创建 `files`、`course-files`、`photos` 三个 Private Bucket。
  - 照片表与 Storage Policy 同时校验相册权限。
  - 修复相册照片数量与封面原子维护函数。
- 禁用账号立即在 Middleware、应用鉴权和 RLS 三层失效。
- 审计日志改为服务端 Admin Client 写入，不再被 RLS 静默拒绝。
- 成员列表和业务模块不再通过 `students` 关系读取成员私密字段。
- Resource 改为：
  - `file:<files.id>` 受信文件引用；或
  - 经过协议校验的 HTTP/HTTPS 外部链接。
- 文件与照片 finalize 增加路径、大小和内容签名复验。
- 回收站永久删除会清理 Storage；失败时写入 `cleanup_jobs`。
- Admin Dashboard 回收站统计改为真实的 6 表统计。
- 新增 `scripts/bootstrap-admin.mjs`，用于安全创建首个管理员。
- 关闭本地/可推送 Auth 配置中的公开注册。
- 增加空 `supabase/seed.sql`，保证 from-scratch reset 不因缺文件失败。

## 修改前必须检查

新 Migration 会把学号约束从 6 位改为 10 位。部署前必须查询：

```sql
SELECT id, student_id, name
FROM public.students
WHERE student_id !~ '^[0-9]{10}$';
```

如果存在结果，必须由用户确认每条记录对应的真实 10 位学号。不得自动补零或猜测。

## 验证结果

- `tsc --noEmit`：通过
- `eslint . --max-warnings=0`：通过
- 旧 Supabase QueryBuilder 强转：无残留
- `resources` Bucket 错误引用：无残留
- Resource 手填 Storage Path：已移除

生产构建在交付环境中受到 Node/容器的
`uv_resident_set_memory` 系统调用限制，未能独立完成；该错误发生在
Next.js 开始编译前，不是 TypeScript 或应用代码错误。部署机器仍须执行
`pnpm build`。

## 部署后必须验证

1. `pnpm supabase migration list` 本地和远端一致。
2. 重新生成 `src/types/database.ts`。
3. Dashboard 中公开注册已关闭。
4. 三个 Storage Bucket 存在且 `public = false`。
5. 创建首个管理员并完成首次改密。
6. 使用 student / class_committee / admin 三个账号做 RLS 测试。
7. 验证禁用账号的现有 Session 立即被踢出。
8. 验证审计日志实际新增记录。
9. 验证文件、照片、资源下载和回收站永久清理。

