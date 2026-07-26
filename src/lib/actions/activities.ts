"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateActivitySchema } from "@/lib/validations/activities";
import { localToTimestamptz } from "@/lib/activity-timezone";
import type { ActionResult, ErrorCode } from "@/types/api";
import type { Database } from "@/types/database";

type ActivityInsert = Database["public"]["Tables"]["activities"]["Insert"];
type ActivityUpdate = Database["public"]["Tables"]["activities"]["Update"];

function activityErrorCode(value?: string): ErrorCode {
  switch (value) {
    case "ACTIVITY_NOT_OPEN":
    case "ALREADY_REGISTERED":
    case "ACTIVITY_FULL":
    case "NOT_FOUND":
    case "AUTH_REQUIRED":
    case "PERMISSION_DENIED":
      return value;
    default:
      return "DATABASE_ERROR";
  }
}

export async function createActivity(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = {
      title: fd.get("title") as string, description: (fd.get("description") as string) || undefined,
      location: (fd.get("location") as string) || undefined,
      startTime: fd.get("startTime") as string, endTime: (fd.get("endTime") as string) || undefined,
      maxParticipants: fd.get("maxParticipants") ? Number(fd.get("maxParticipants")) : undefined,
      status: (fd.get("status") as string) || undefined,
    };
    const p = CreateActivitySchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    const supabase = await createClient();
    const insert: ActivityInsert = {
      title: p.data.title, description: p.data.description ?? null,
      location: p.data.location ?? null,
      start_time: localToTimestamptz(p.data.startTime),
      end_time: p.data.endTime ? localToTimestamptz(p.data.endTime) : null,
      max_participants: p.data.maxParticipants ?? null,
      status: p.data.status ?? "draft", organizer_id: user.id,
    };
    const { data, error } = await supabase.from("activities").insert(insert).select().single();
    if (error) throw error;
    revalidatePath("/activities");
    return { success: true, data: { id: data.id } };
  } catch (e) { console.error("[createActivity]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

export async function updateActivity(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("activities").select("organizer_id").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "活动不存在" } };
    if (existing.organizer_id !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权编辑此活动" } };

    const upd: ActivityUpdate = {};
    const fields = ["title", "description", "location", "status"] as const;
    for (const f of fields) { const v = fd.get(f); if (v) (upd as Record<string, unknown>)[f] = v; }
    const st = fd.get("startTime"); if (st) (upd as Record<string, unknown>)["start_time"] = localToTimestamptz(st as string);
    const et = fd.get("endTime"); (upd as Record<string, unknown>)["end_time"] = et ? localToTimestamptz(et as string) : null;
    const mp = fd.get("maxParticipants"); (upd as Record<string, unknown>)["max_participants"] = mp ? Number(mp) : null;
    if (Object.keys(upd as Record<string, unknown>).length === 0) return { success: false, error: { code: "VALIDATION_ERROR", message: "至少需要修改一个字段" } };

    const { error } = await supabase
      .from("activities")
      .update(upd)
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/activities"); revalidatePath(`/activities/${id}`);
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateActivity]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

export async function deleteActivity(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("activities").select("organizer_id").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "活动不存在" } };
    if (existing.organizer_id !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除此活动" } };
    const { error } = await supabase
      .from("activities")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/activities");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteActivity]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}

export async function joinActivity(activityId: string): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("join_activity", { p_activity_id: activityId });
    if (error) throw error;
    const result = data as { success: boolean; error?: string; message?: string; data?: { id: string } };
    if (!result.success) return { success: false, error: { code: activityErrorCode(result.error), message: result.message ?? "报名失败" } };
    revalidatePath("/activities");
    return { success: true, data: { id: result.data!.id } };
  } catch (e) { console.error("[joinActivity]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "报名失败" } }; }
}

export async function leaveActivity(activityId: string): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("leave_activity", { p_activity_id: activityId });
    if (error) throw error;
    const result = data as { success: boolean; error?: string; message?: string; data?: { id: string } };
    if (!result.success) return { success: false, error: { code: activityErrorCode(result.error), message: result.message ?? "取消失败" } };
    revalidatePath("/activities");
    return { success: true, data: { id: result.data!.id } };
  } catch (e) { console.error("[leaveActivity]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "取消失败" } }; }
}
