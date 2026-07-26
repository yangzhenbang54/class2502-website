/**
 * One-time script: Create the first admin user.
 * Run: npx tsx scripts/create-admin.ts
 */
import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function main() {
  const email = "000000@class2502.njue.edu.cn";
  const password = "Admin@2502"; // Change after first login

  console.log("Creating admin user...");

  // 1. Create Auth user
  const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { student_id: "000000", name: "系统管理员" },
  });

  if (authError) {
    if (authError.message.includes("already been registered")) {
      console.log("User already exists, fetching...");
      // Find existing user
      const { data: users } = await supabaseAdmin.auth.admin.listUsers();
      const existing = users?.users.find((u) => u.email === email);
      if (existing) {
        console.log(`Existing user ID: ${existing.id}`);
        await setAdminRole(existing.id);
      }
      return;
    }
    console.error("Auth error:", authError.message);
    return;
  }

  console.log(`Auth user created: ${authUser.user.id}`);

  // 2. Wait for trigger
  await new Promise((r) => setTimeout(r, 1000));

  // 3. Update to admin role
  await setAdminRole(authUser.user.id);

  console.log("\nDone! Login credentials:");
  console.log(`  URL: http://localhost:3000/login`);
  console.log(`  学号: 000000`);
  console.log(`  密码: ${password}`);
  console.log(`  ⚠️  Change password after first login.`);
}

async function setAdminRole(userId: string) {
  const { error } = await supabaseAdmin
    .from("students")
    .update({ role_id: (await getAdminRoleId())! })
    .eq("id", userId);

  if (error) console.error("Role update error:", error.message);
  else console.log("Role set to admin.");
}

async function getAdminRoleId() {
  const { data } = await supabaseAdmin.from("roles").select("id").eq("slug", "admin").single();
  return data?.id;
}

main();
