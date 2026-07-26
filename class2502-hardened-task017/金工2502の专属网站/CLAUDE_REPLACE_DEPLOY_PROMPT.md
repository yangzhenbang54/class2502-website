# 给 Claude 的替换与部署提示词

请对当前仓库执行一次“差异合并 + 云端部署验证”。我会提供一个修复后的完整
ZIP。请严格遵守以下要求。

## 安全边界

1. 不要输出、回显、提交或记录 `.env.local` 中的任何密钥。
2. 保留当前仓库的 `.git`、`.env.local`、`supabase/.temp` 和所有未提交用户修改。
3. 不要整目录删除后覆盖。先解压到临时目录，再逐文件比较和合并。
4. 不要复制 ZIP 中的 `node_modules`、`.next`、构建缓存或临时文件。
5. 不要修改已部署的旧 Migration；只新增
   `20260726000008_release_hardening.sql`。
6. 遇到旧学生学号不是 10 位时必须停止并询问用户，禁止自动补零或猜测。
7. 不要使用 `any`、`@ts-ignore`、`@ts-expect-error` 或新的 Supabase
   QueryBuilder 双重强转掩盖错误。

## 第一步：备份和检查

1. 显示 `git status --short`。
2. 创建一个新分支或提交前备份点。
3. 检查 `.env.local` 已被 Git ignore。
4. 只显示可能包含 Secret 的文件名，不显示 Secret 内容：

```powershell
git grep -l "sb_secret_"
git check-ignore .env.local
```

5. 使用现有服务端环境和只读查询检查：

```sql
SELECT id, student_id, name
FROM public.students
WHERE student_id !~ '^[0-9]{10}$';
```

若有结果，停止部署并让用户提供每条记录的真实 10 位学号映射。

## 第二步：差异合并

把 ZIP 解压到临时目录，比较后合并以下新增/修改内容：

- `supabase/migrations/20260726000008_release_hardening.sql`
- `supabase/seed.sql`
- `supabase/config.toml`
- `scripts/bootstrap-admin.mjs`
- `package.json`
- `src/middleware.ts`
- `src/app/(dashboard)/layout.tsx`
- `src/app/(dashboard)/resources/new/page.tsx`
- `src/app/(dashboard)/resources/[id]/edit/page.tsx`
- `src/components/features/resources/resource-form.tsx`
- `src/lib/auth.ts`
- `src/lib/constants.ts`
- `src/lib/admin/audit.ts`
- `src/lib/actions/activities.ts`
- `src/lib/actions/admin.ts`
- `src/lib/actions/albums.ts`
- `src/lib/actions/courses.ts`
- `src/lib/actions/files.ts`
- `src/lib/actions/notices.ts`
- `src/lib/actions/photos.ts`
- `src/lib/actions/resources.ts`
- `src/lib/queries/member-directory.ts`
- `src/lib/queries/activities.ts`
- `src/lib/queries/admin-dashboard.ts`
- `src/lib/queries/albums.ts`
- `src/lib/queries/courses.ts`
- `src/lib/queries/files.ts`
- `src/lib/queries/members.ts`
- `src/lib/queries/notices.ts`
- `src/lib/queries/resources.ts`
- `src/lib/validations/resources.ts`

保留当前仓库中与这些文件不冲突的用户修改。完成后运行：

```powershell
git diff --check
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
```

## 第三步：部署云端

确认当前链接项目为：

```text
zfzmdxecppdssbavzzhc
```

如果未链接：

```powershell
pnpm supabase link --project-ref zfzmdxecppdssbavzzhc
```

推送 Migration：

```powershell
pnpm supabase db push
pnpm supabase migration list
```

随后重新生成真实类型。必须输出 UTF-8 无 BOM，并先生成临时文件，成功后再替换
`src/types/database.ts`。不要手工维护生成类型。

生成后运行：

```powershell
pnpm typecheck
pnpm lint
pnpm build
```

## 第四步：Auth 与 Storage 检查

1. 将云端 Auth 的公开注册关闭。`supabase/config.toml` 已设置
   `enable_signup = false`，但仍需确认远端 Dashboard 配置已经生效。
2. 确认 Storage 中存在：
   - `files`
   - `course-files`
   - `photos`
3. 三个 Bucket 必须全部为 Private。
4. 查询 `storage.buckets` 和相关 Storage Policy，确认 Migration 已生效。
5. 确认 `anon` 无法直接读取 `students`、`profiles`、文件或照片。

## 第五步：创建首个管理员

仅当数据库中尚无管理员时运行：

```powershell
pnpm bootstrap-admin -- <10位学号> "<管理员姓名>"
```

该脚本读取 `.env.local`，不会把 Service Key 写入代码。临时密码只显示一次。
要求用户立即登录并修改密码。

## 第六步：集成测试

至少创建 student、class_committee、admin 三个开发测试账号并验证：

1. 未登录用户无法访问 Dashboard/Data API 私密数据。
2. student 只能查看公开业务内容，不能创建或修改。
3. class_committee 只能修改自己负责的通知、活动、相册和资源。
4. admin 可以管理账号和回收站。
5. 禁用账号后，已有 Session 下次请求立即退出。
6. `admin_audit_logs` 在每个 Admin Action 后真实增加记录。
7. 文件和照片不能跨用户 finalize。
8. 未发布相册的照片不能被 student 通过 Storage SDK 直接下载。
9. Resource 只接受文件中心 file ID 或 HTTP/HTTPS 外链。
10. 永久删除文件、课程或相册时 Storage 对象被清理；失败则产生
    `cleanup_jobs`。
11. 活动并发报名不超额，Last Admin 保护仍有效。

## 最终报告

报告以下内容：

- 实际合并文件清单
- Migration 本地/远端状态
- 新生成 `database.ts` 行数
- Auth 注册设置
- Bucket 与 Policy 状态
- typecheck / lint / build 结果
- 三角色测试结果
- 审计、Storage、并发测试结果
- 未完成或失败项

在所有集成测试通过前，状态标记为 `Integration Ready`，不要标记为 RC。

