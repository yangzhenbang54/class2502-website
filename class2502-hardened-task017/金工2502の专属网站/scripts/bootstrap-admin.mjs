import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [, , studentId, name] = process.argv;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const authDomain =
  process.env.NEXT_PUBLIC_AUTH_DOMAIN || "@class2502.njue.edu.cn";

if (!url || !serviceKey) {
  console.error("缺少 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY。");
  process.exit(1);
}
if (!studentId || !/^\d{10}$/.test(studentId)) {
  console.error("用法：pnpm bootstrap-admin -- <10位学号> <姓名>");
  process.exit(1);
}
if (!name || name.trim().length > 100) {
  console.error("请输入有效姓名。");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const email = `${studentId}${authDomain}`;
const tempPassword = `${randomBytes(12).toString("base64url")}A1`;

const { data: authData, error: authError } =
  await supabase.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { student_id: studentId, name: name.trim() },
  });

if (authError || !authData.user) {
  console.error("创建 Auth 用户失败：", authError?.message ?? "未知错误");
  process.exit(1);
}

const userId = authData.user.id;
const { data: role, error: roleError } = await supabase
  .from("roles")
  .select("id")
  .eq("slug", "admin")
  .single();

if (roleError || !role) {
  await supabase.auth.admin.deleteUser(userId);
  console.error("找不到 admin 角色，已回滚 Auth 用户。");
  process.exit(1);
}

const { error: updateError } = await supabase
  .from("students")
  .update({ role_id: role.id, is_active: true })
  .eq("id", userId);

if (updateError) {
  await supabase.auth.admin.deleteUser(userId);
  console.error("提升管理员失败，已回滚 Auth 用户：", updateError.message);
  process.exit(1);
}

process.stdout.write(
  [
    "首个管理员创建成功。",
    `学号：${studentId}`,
    `临时密码：${tempPassword}`,
    "请立即登录并修改临时密码；该密码不会再次显示。",
    "",
  ].join("\n")
);
