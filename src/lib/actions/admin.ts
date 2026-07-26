"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import { AUTH_DOMAIN } from "@/lib/constants";
import { writeAuditLog } from "@/lib/admin/audit";
import type { ActionResult } from "@/types/api";

type MutateResult = Promise<{ error: Error | null }>;

async function selectOne(table: string, id: string) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).select("*").eq("id", id).single() as unknown as Promise<{ data: Record<string, unknown> | null; error: Error | null }>;
}
async function updateRow(table: string, id: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).update(data).eq("id", id) as unknown as MutateResult;
}

// ============================================================
// createStudent (Auth Admin + trigger verification + compensation + audit)
// ============================================================
export async function createStudent(_prev: ActionResult<{ id: string; tempPassword: string }> | null, fd: FormData): Promise<ActionResult<{ id: string; tempPassword: string }>> {
  try {
    const admin = await requireRole("admin");
    const studentId = fd.get("studentId") as string;
    const name = fd.get("name") as string;
    if (!/^\d{6}$/.test(studentId)) return { success: false, error: { code: "VALIDATION_ERROR", message: "学号为6位数字" } };
    if (!name || name.length > 100) return { success: false, error: { code: "VALIDATION_ERROR", message: "请输入有效姓名" } };

    const email = `${studentId}${AUTH_DOMAIN}`;
    const tempPassword = crypto.randomUUID().slice(0, 12) + "A1";

    const adminClient = createAdminClient();
    const { data: authUser, error: authError } = await adminClient.auth.admin.createUser({
      email, password: tempPassword, email_confirm: true,
      user_metadata: { student_id: studentId, name },
    });

    if (authError || !authUser.user) {
      return { success: false, error: { code: "DATABASE_ERROR", message: authError?.message ?? "创建账号失败" } };
    }

    const supabase = await createClient();
    const { data: student } = await (supabase.from("students") as ReturnType<typeof supabase.from>)
      .select("id").eq("id", authUser.user.id).single() as unknown as { data: { id: string } | null };
    if (!student) {
      await adminClient.auth.admin.deleteUser(authUser.user.id);
      await writeAuditLog(admin.id, "create_student_compensation", "auth_user", authUser.user.id, {}, {}, { reason: "trigger_failed", student_id: studentId });
      return { success: false, error: { code: "DATABASE_ERROR", message: "学生记录创建失败，已回滚Auth账号" } };
    }

    await writeAuditLog(admin.id, "create_student", "students", student.id, {}, { student_id: studentId, name });
    revalidatePath("/admin/students");
    return { success: true, data: { id: student.id, tempPassword } };
  } catch (e) { console.error("[createStudent]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

// ============================================================
// toggleStudentActive (Auth Admin ban_duration + audit + last-admin guard)
// ============================================================
export async function toggleStudentActive(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("admin");
    const targetId = fd.get("id") as string;
    if (targetId === admin.id) return { success: false, error: { code: "VALIDATION_ERROR", message: "不能禁用自己" } };

    const supabase = await createClient();
    const { data: target } = await selectOne("students", targetId);
    if (!target) return { success: false, error: { code: "NOT_FOUND", message: "学生不存在" } };

    const newState = !(target["is_active"] as boolean);
    const targetRole = (target["roles"] as { slug: string } | null)?.slug;

    // Last-admin guard via advisory lock RPC
    if (!newState && targetRole === "admin") {
      const { data: gr } = await (supabase.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: { success: boolean; message?: string } }>)("guard_last_admin", { p_target_id: targetId, p_action: "disable" }) as unknown as { data: { success: boolean; message?: string } };
      if (!gr?.success) return { success: false, error: { code: "VALIDATION_ERROR", message: gr?.message ?? "不能禁用最后一个管理员" } };
    }

    // Auth Admin ban/unban
    const adminClient = createAdminClient();
    if (!newState) {
      await adminClient.auth.admin.updateUserById(targetId, { ban_duration: "876600h" });
    } else {
      await adminClient.auth.admin.updateUserById(targetId, { ban_duration: "none" });
    }

    await updateRow("students", targetId, { is_active: newState });
    await writeAuditLog(admin.id, newState ? "enable_student" : "disable_student", "students", targetId, { is_active: !newState }, { is_active: newState });
    revalidatePath("/admin/students");
    return { success: true, data: undefined };
  } catch (e) { console.error("[toggleStudentActive]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "操作失败" } }; }
}

// ============================================================
// resetStudentPassword (partial failure handling + audit)
// ============================================================
export async function resetStudentPassword(_prev: ActionResult<{ tempPassword: string }> | null, fd: FormData): Promise<ActionResult<{ tempPassword: string }>> {
  try {
    const admin = await requireRole("admin");
    const targetId = fd.get("id") as string;
    const tempPassword = crypto.randomUUID().slice(0, 12) + "A1";

    const adminClient = createAdminClient();
    const { error: authError } = await adminClient.auth.admin.updateUserById(targetId, { password: tempPassword });
    if (authError) return { success: false, error: { code: "DATABASE_ERROR", message: "重置失败" } };

    const { error: dbError } = await updateRow("students", targetId, { password_changed_at: null });
    if (dbError) {
      await writeAuditLog(admin.id, "reset_password_partial_failure", "students", targetId, {}, { error: "db_update_failed" });
      return { success: false, error: { code: "DATABASE_ERROR", message: "密码已重置但状态同步失败，请联系技术支持" } };
    }

    await writeAuditLog(admin.id, "reset_password", "students", targetId, {}, {});
    revalidatePath("/admin/students");
    return { success: true, data: { tempPassword } };
  } catch (e) { console.error("[resetStudentPassword]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "重置失败" } }; }
}

// ============================================================
// updateStudentRole (last-admin guard + audit)
// ============================================================
export async function updateStudentRole(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("admin");
    const targetId = fd.get("id") as string;
    const roleSlug = fd.get("role") as string;
    if (!["student", "class_committee", "admin"].includes(roleSlug)) return { success: false, error: { code: "VALIDATION_ERROR", message: "无效角色" } };
    if (targetId === admin.id) return { success: false, error: { code: "VALIDATION_ERROR", message: "不能修改自己的角色" } };

    const supabase = await createClient();
    const { data: target } = await selectOne("students", targetId);
    if (!target) return { success: false, error: { code: "NOT_FOUND", message: "学生不存在" } };
    const oldRole = (target["roles"] as { slug: string } | null)?.slug ?? "student";

    if (oldRole === "admin" && roleSlug !== "admin") {
      const { data: gr } = await (supabase.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: { success: boolean; message?: string } }>)("guard_last_admin", { p_target_id: targetId, p_action: "demote" }) as unknown as { data: { success: boolean; message?: string } };
      if (!gr?.success) return { success: false, error: { code: "VALIDATION_ERROR", message: gr?.message ?? "不能移除最后一个管理员" } };
    }

    const { data: role } = await (supabase.from("roles") as ReturnType<typeof supabase.from>).select("id").eq("slug", roleSlug).single() as unknown as { data: { id: string } | null };
    if (!role) return { success: false, error: { code: "NOT_FOUND", message: "角色不存在" } };

    await updateRow("students", targetId, { role_id: role.id });
    await writeAuditLog(admin.id, "update_role", "students", targetId, { role: oldRole }, { role: roleSlug });
    revalidatePath("/admin/students");
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateStudentRole]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

// ============================================================
// Trash restore + permanent delete (with audit)
// ============================================================
const RESTORABLE_TABLES = ["courses", "notices", "resources", "activities", "albums", "files"] as const;

export async function restoreTrashItem(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("admin");
    const table = fd.get("table") as string;
    const id = fd.get("id") as string;
    if (!RESTORABLE_TABLES.includes(table as typeof RESTORABLE_TABLES[number])) return { success: false, error: { code: "VALIDATION_ERROR", message: "无效的表" } };
    await updateRow(table, id, { deleted_at: null });
    await writeAuditLog(admin.id, "restore", table, id);
    revalidatePath("/admin/trash");
    return { success: true, data: undefined };
  } catch (e) { console.error("[restoreTrashItem]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "恢复失败" } }; }
}

export async function permanentDelete(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("admin");
    const table = fd.get("table") as string;
    const id = fd.get("id") as string;
    const confirmText = fd.get("confirm") as string;
    if (confirmText !== "永久删除") return { success: false, error: { code: "VALIDATION_ERROR", message: "请输入'永久删除'确认" } };
    if (!RESTORABLE_TABLES.includes(table as typeof RESTORABLE_TABLES[number])) return { success: false, error: { code: "VALIDATION_ERROR", message: "无效的表" } };

    const supabase = await createClient();
    const { error } = await (supabase.from(table) as ReturnType<typeof supabase.from>).delete().eq("id", id) as unknown as { error: Error | null };
    if (error) throw error;
    await writeAuditLog(admin.id, "permanent_delete", table, id);
    revalidatePath("/admin/trash");
    return { success: true, data: undefined };
  } catch (e) { console.error("[permanentDelete]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
