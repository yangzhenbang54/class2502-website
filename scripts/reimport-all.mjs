import { createClient } from "@supabase/supabase-js";

const admin = createClient(
  "https://zfzmdxecppdssbavzzhc.supabase.co",
  "sb_secret_Mte-4uLdWEBi3GbUM-Hx2g_5mjc9xR9",
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// Real roster — 金工2502
const roster = [
  "2120251935 王先念", "2120252070 刘佳艺", "2120252375 陈信中", "2120252413 刘钰婷",
  "2120252440 黄筱程", "2120252452 葛沁萌", "2120252460 陈欣妍", "2120252469 胡梓岩",
  "2120252470 张智鑫", "2120252492 华景曼", "2120252493 陈羽菲", "2120252495 吴佳琪",
  "2120252502 余俊霖", "2120252505 田蕊",   "2120252511 谢钦泽", "2120252519 周哲宇",
  "2120252524 陈星璇", "2120252536 范涛萱", "2120252538 杨振邦", "2120252549 王乐涵",
  "2120252554 朱馨怡", "2120252569 焦文翔", "2120252570 钱润希", "2120252571 邓应彤",
  "2120252574 韩佳玲", "2120252587 毛文佳", "2120252591 王尹航", "2120252592 张宇涵",
  "2120252593 颜宇晨", "2120252596 路子轩", "2120252598 石诺",   "2120252605 王灿",
  "2120252617 曹天宇", "2120252625 韩婧烨", "2120252627 赵晨菲", "2120252629 顾欣",
  "2120252631 倪天悦", "2120252638 张涵茗", "2120252640 李静雯", "2120252653 薛又慈",
  "2120252655 崔心莹", "2120252659 张启哲", "2120252660 袁梓涵", "2120252667 宋宛洢",
  "2120252871 卜静雅", "2120253332 郑汪思琪", "2120253335 项昕", "2120253338 杜天诚",
  "2120254214 胡嘉城",
];

// Admin: 杨振邦 (2120252538)
// Committee: 王先念, 刘佳艺, 陈信中, 刘钰婷 (first 4 as temporary committee)
const adminSid = "2120252538";
const committeeSids = ["2120251935", "2120252070", "2120252375", "2120252413"];

console.log("=== Step 1: Cleaning old data ===\n");

// Delete all existing users from auth (will cascade delete students/profiles)
const { data: users } = await admin.auth.admin.listUsers({ perPage: 100 });
console.log(`Found ${users.users.length} existing users`);

for (const u of users.users) {
  await admin.auth.admin.deleteUser(u.id);
  console.log(`  Deleted auth user: ${u.email}`);
}
await new Promise((r) => setTimeout(r, 2000));

// Now fix the constraint
console.log("\n=== Step 2: Fixing constraint ===\n");
await admin.rpc("exec_sql", { sql: "ALTER TABLE students DROP CONSTRAINT IF EXISTS chk_student_id_format;" });
await admin.rpc("exec_sql", { sql: "ALTER TABLE students ADD CONSTRAINT chk_student_id_format CHECK (student_id ~ '^\\d{10}$');" });
console.log("Constraint updated to 10-digit student_id");

// Also clear test data
await admin.from("courses").delete().neq("id", "00000000-0000-0000-0000-000000000000");
await admin.from("notices").delete().neq("id", "00000000-0000-0000-0000-000000000000");
await admin.from("activities").delete().neq("id", "00000000-0000-0000-0000-000000000000");
await admin.from("albums").delete().neq("id", "00000000-0000-0000-0000-000000000000");
console.log("Test data cleared");

console.log("\n=== Step 3: Importing 50 students ===\n");

const domain = "@class2502.njue.edu.cn";
let created = 0, failed = 0;

for (const line of roster) {
  const [id, ...nameParts] = line.split(" ");
  const name = nameParts.join(" ");
  const email = `${id}${domain}`;
  const password = `${id.slice(-6)}@Njue`;

  try {
    const { data, error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { student_id: id, name },
    });
    if (error) { failed++; console.error(`❌ ${id} ${name}: ${error.message}`); continue; }

    await new Promise((r) => setTimeout(r, 600));

    // Set role
    const roleSlug = id === adminSid ? "admin" : committeeSids.includes(id) ? "class_committee" : "student";
    const { data: role } = await admin.from("roles").select("id").eq("slug", roleSlug).single();
    await admin.from("students").update({ name, role_id: role.id }).eq("id", data.user.id);

    const roleLabel = roleSlug === "admin" ? "👑" : roleSlug === "class_committee" ? "⭐" : "  ";
    created++;
    console.log(`${roleLabel} ✅ ${id} ${name}`);
  } catch (e) { failed++; console.error(`❌ ${id} ${name}: ${e.message}`); }
}

console.log(`\n=== Done: ${created} created, ${failed} failed ===`);
