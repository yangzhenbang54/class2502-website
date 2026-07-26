import { createClient } from "@supabase/supabase-js";

const URL = "https://zfzmdxecppdssbavzzhc.supabase.co";
const SERVICE_KEY = "sb_secret_Mte-4uLdWEBi3GbUM-Hx2g_5mjc9xR9";

const admin = createClient(URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

const email = "000000@class2502.njue.edu.cn";
const password = "Admin@2502";

console.log("Creating admin...");
const { data: u, error } = await admin.auth.admin.createUser({
  email, password, email_confirm: true,
  user_metadata: { student_id: "000000", name: "系统管理员" },
});

if (error) {
  if (error.message.includes("already")) {
    console.log("User exists. Finding...");
    const { data: users } = await admin.auth.admin.listUsers({ perPage: 100 });
    const found = users?.users.find((x) => x.email === email);
    if (found) {
      console.log(`Found: ${found.id}`);
      // Set role
      const { data: role } = await admin.from("roles").select("id").eq("slug", "admin").single();
      await admin.from("students").update({ role_id: role.id }).eq("id", found.id);
      console.log("Role set to admin.");
    }
  } else {
    console.error("Error:", error.message);
  }
} else {
  console.log(`Created: ${u.user.id}`);
  await new Promise((r) => setTimeout(r, 2000));
  const { data: role } = await admin.from("roles").select("id").eq("slug", "admin").single();
  await admin.from("students").update({ role_id: role.id }).eq("id", u.user.id);
  console.log("Role set to admin.");
}

console.log(`\n学号: 000000  密码: ${password}`);
