"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import { AUTH_DOMAIN } from "@/lib/constants";
import { writeAuditLog } from "@/lib/admin/audit";
import type { ActionResult } from "@/types/api";

const RESTORABLE_TABLES = ["courses", "notices", "resources", "activities", "albums", "files"] as const;
type TrashTable = (typeof RESTORABLE_TABLES)[number];
type StorageTarget = { bucket: "files" | "course-files" | "photos"; path: string };

async function getStorageTargets(
  table: TrashTable,
  id: string
): Promise<StorageTarget[]> {
  const adminClient = createAdminClient();
  switch (table) {
    case "files": {
      const { data } = await adminClient
        .from("files")
        .select("file_url")
        .eq("id", id)
        .maybeSingle();
      return data?.file_url ? [{ bucket: "files", path: data.file_url }] : [];
    }
    case "courses": {
      const { data } = await adminClient
        .from("course_files")
        .select("file_url")
        .eq("course_id", id);
      return (data ?? []).map((file) => ({
        bucket: "course-files" as const,
        path: file.file_url,
      }));
    }
    case "albums": {
      const { data } = await adminClient
        .from("photos")
        .select("url")
        .eq("album_id", id);
      return (data ?? []).map((photo) => ({
        bucket: "photos" as const,
        path: photo.url,
      }));
    }
    default:
      return [];
  }
}

async function removeStorageTargets(
  targets: StorageTarget[],
  targetType: TrashTable,
  targetId: string
) {
  const adminClient = createAdminClient();
  for (const target of targets) {
    const { error } = await adminClient.storage
      .from(target.bucket)
      .remove([target.path]);
    if (!error) continue;
    const { error: queueError } = await adminClient.from("cleanup_jobs").insert({
      target_type: targetType,
      target_id: targetId,
      storage_bucket: target.bucket,
      storage_path: target.path,
      error_message: error.message,
      status: "pending",
    });
    if (queueError) {
      console.error("[cleanup job enqueue failed]", queueError);
    }
  }
}

async function deleteTrashItem(table: TrashTable, id: string) {
  const supabase = await createClient();
  switch (table) {
    case "courses": return supabase.from("courses").delete().eq("id", id);
    case "notices": return supabase.from("notices").delete().eq("id", id);
    case "resources": return supabase.from("resources").delete().eq("id", id);
    case "activities": return supabase.from("activities").delete().eq("id", id);
    case "albums": return supabase.from("albums").delete().eq("id", id);
    case "files": return supabase.from("files").delete().eq("id", id);
  }
}

async function restoreTrashItemById(table: TrashTable, id: string) {
  const supabase = await createClient();
  switch (table) {
    case "courses": return supabase.from("courses").update({ deleted_at: null }).eq("id", id);
    case "notices": return supabase.from("notices").update({ deleted_at: null }).eq("id", id);
    case "resources": return supabase.from("resources").update({ deleted_at: null }).eq("id", id);
    case "activities": return supabase.from("activities").update({ deleted_at: null }).eq("id", id);
    case "albums": return supabase.from("albums").update({ deleted_at: null }).eq("id", id);
    case "files": return supabase.from("files").update({ deleted_at: null }).eq("id", id);
  }
}

// ============================================================
// createStudent
// ============================================================
export async function createStudent(_prev: ActionResult<{ id: string; tempPassword: string }> | null, fd: FormData): Promise<ActionResult<{ id: string; tempPassword: string }>> {
  try {
    const admin = await requireRole("admin");
    const studentId = fd.get("studentId") as string;
    const name = fd.get("name") as string;
    if (!/^\d{10}$/.test(studentId)) return { success: false, error: { code: "VALIDATION_ERROR", message: "学号为10位数字" } };
    if (!name || name.length > 100) return { success: false, error: { code: "VALIDATION_ERROR", message: "请输入有效姓名" } };

    const email = `${studentId}${AUTH_DOMAIN}`;
    const tempPassword = crypto.randomUUID().slice(0, 12) + "A1";

    const adminClient = createAdminClient();
    const { data: authUser, error: authError } = await adminClient.auth.admin.createUser({ email, password: tempPassword, email_confirm: true, user_metadata: { student_id: studentId, name } });
    if (authError || !authUser.user) return { success: false, error: { code: "DATABASE_ERROR", message: authError?.message ?? "创建账号失败" } };

    const supabase = await createClient();
    const { data: student } = await supabase.from("students").select("id").eq("id", authUser.user.id).single();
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
// toggleStudentActive
// ============================================================
export async function toggleStudentActive(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("admin");
    const targetId = fd.get("id") as string;
    if (targetId === admin.id) return { success: false, error: { code: "VALIDATION_ERROR", message: "不能禁用自己" } };

    const supabase = await createClient();
    const { data: target } = await supabase.from("students").select("is_active, roles(slug)").eq("id", targetId).single();
    if (!target) return { success: false, error: { code: "NOT_FOUND", message: "学生不存在" } };

    const newState = !target.is_active;
    const roles = target.roles as { slug: string } | null;

    if (!newState && roles?.slug === "admin") {
      const { data: gr } = await supabase.rpc("guard_last_admin", { p_target_id: targetId, p_action: "disable" });
      const result = gr as { success: boolean; message?: string };
      if (!result.success) return { success: false, error: { code: "VALIDATION_ERROR", message: result.message ?? "不能禁用最后一个管理员" } };
    }

    const adminClient = createAdminClient();
    const { error: authError } = !newState
      ? await adminClient.auth.admin.updateUserById(targetId, { ban_duration: "876600h" })
      : await adminClient.auth.admin.updateUserById(targetId, { ban_duration: "none" });
    if (authError) throw authError;

    const { error: updateError } = await adminClient
      .from("students")
      .update({ is_active: newState })
      .eq("id", targetId);
    if (updateError) {
      await adminClient.auth.admin.updateUserById(targetId, {
        ban_duration: newState ? "876600h" : "none",
      });
      throw updateError;
    }
    await writeAuditLog(admin.id, newState ? "enable_student" : "disable_student", "students", targetId, { is_active: !newState }, { is_active: newState });
    revalidatePath("/admin/students");
    return { success: true, data: undefined };
  } catch (e) { console.error("[toggleStudentActive]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "操作失败" } }; }
}

// ============================================================
// resetStudentPassword
// ============================================================
export async function resetStudentPassword(_prev: ActionResult<{ tempPassword: string }> | null, fd: FormData): Promise<ActionResult<{ tempPassword: string }>> {
  try {
    const admin = await requireRole("admin");
    const targetId = fd.get("id") as string;
    const tempPassword = crypto.randomUUID().slice(0, 12) + "A1";

    const adminClient = createAdminClient();
    const { error: authError } = await adminClient.auth.admin.updateUserById(targetId, { password: tempPassword });
    if (authError) return { success: false, error: { code: "DATABASE_ERROR", message: "重置失败" } };

    const supabase = await createClient();
    const { error: dbError } = await supabase.from("students").update({ password_changed_at: null }).eq("id", targetId);
    if (dbError) {
      await writeAuditLog(admin.id, "reset_password_partial_failure", "students", targetId, {}, { error: "db_update_failed" });
      return { success: false, error: { code: "DATABASE_ERROR", message: "密码已重置但状态同步失败" } };
    }
    await writeAuditLog(admin.id, "reset_password", "students", targetId, {}, {});
    revalidatePath("/admin/students");
    return { success: true, data: { tempPassword } };
  } catch (e) { console.error("[resetStudentPassword]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "重置失败" } }; }
}

// ============================================================
// updateStudentRole
// ============================================================
export async function updateStudentRole(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("admin");
    const targetId = fd.get("id") as string;
    const roleSlug = fd.get("role") as string;
    if (!["student", "class_committee", "admin"].includes(roleSlug)) return { success: false, error: { code: "VALIDATION_ERROR", message: "无效角色" } };
    if (targetId === admin.id) return { success: false, error: { code: "VALIDATION_ERROR", message: "不能修改自己的角色" } };

    const supabase = await createClient();
    const { data: target } = await supabase.from("students").select("roles(slug)").eq("id", targetId).single();
    if (!target) return { success: false, error: { code: "NOT_FOUND", message: "学生不存在" } };
    const roles = target.roles as { slug: string } | null;
    const oldRole = roles?.slug ?? "student";

    if (oldRole === "admin" && roleSlug !== "admin") {
      const { data: gr } = await supabase.rpc("guard_last_admin", { p_target_id: targetId, p_action: "demote" });
      const result = gr as { success: boolean; message?: string };
      if (!result.success) return { success: false, error: { code: "VALIDATION_ERROR", message: result.message ?? "不能移除最后一个管理员" } };
    }

    const { data: role } = await supabase.from("roles").select("id").eq("slug", roleSlug).single();
    if (!role) return { success: false, error: { code: "NOT_FOUND", message: "角色不存在" } };

    const adminClient = createAdminClient();
    const { error: updateError } = await adminClient
      .from("students")
      .update({ role_id: role.id })
      .eq("id", targetId);
    if (updateError) throw updateError;
    await writeAuditLog(admin.id, "update_role", "students", targetId, { role: oldRole }, { role: roleSlug });
    revalidatePath("/admin/students");
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateStudentRole]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

// ============================================================
// Trash
// ============================================================
export async function restoreTrashItem(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("admin");
    const table = fd.get("table") as string;
    const id = fd.get("id") as string;
    if (!RESTORABLE_TABLES.includes(table as TrashTable)) return { success: false, error: { code: "VALIDATION_ERROR", message: "无效的表" } };
    const { error } = await restoreTrashItemById(table as TrashTable, id);
    if (error) throw error;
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
    if (!RESTORABLE_TABLES.includes(table as TrashTable)) return { success: false, error: { code: "VALIDATION_ERROR", message: "无效的表" } };

    const safeTable = table as TrashTable;
    const storageTargets = await getStorageTargets(safeTable, id);
    const { error } = await deleteTrashItem(safeTable, id);
    if (error) throw error;
    await removeStorageTargets(storageTargets, safeTable, id);
    await writeAuditLog(admin.id, "permanent_delete", table, id);
    revalidatePath("/admin/trash");
    return { success: true, data: undefined };
  } catch (e) { console.error("[permanentDelete]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
