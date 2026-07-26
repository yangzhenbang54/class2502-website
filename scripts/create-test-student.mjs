import { createClient } from "@supabase/supabase-js";

const admin = createClient(
  "https://zfzmdxecppdssbavzzhc.supabase.co",
  "sb_secret_Mte-4uLdWEBi3GbUM-Hx2g_5mjc9xR9",
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const students = [
  { id: "250201", name: "张三", role: "student", pw: "Test@2502" },
  { id: "250202", name: "李四", role: "class_committee", pw: "Test@2502" },
];

for (const s of students) {
  const email = `${s.id}@class2502.njue.edu.cn`;
  const { data: u, error } = await admin.auth.admin.createUser({
    email, password: s.pw, email_confirm: true,
    user_metadata: { student_id: s.id, name: s.name },
  });
  if (error) {
    if (error.message.includes("already")) console.log(`${s.id} already exists`);
    else console.error(`${s.id} error:`, error.message);
    continue;
  }
  await new Promise((r) => setTimeout(r, 1500));
  const { data: role } = await admin.from("roles").select("id").eq("slug", s.role).single();
  await admin.from("students").update({ role_id: role.id }).eq("id", u.user.id);
  console.log(`${s.id} ${s.name} (${s.role}) created`);
}
console.log("\nAll test accounts ready.");
