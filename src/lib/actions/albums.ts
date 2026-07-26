"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateAlbumSchema } from "@/lib/validations/albums";
import type { ActionResult } from "@/types/api";

type MutateResult = Promise<{ error: Error | null }>;
type QueryResult<T> = Promise<{ data: T | null; error: Error | null }>;

async function insertRow(table: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).insert(data).select().single() as unknown as QueryResult<Record<string, unknown>>;
}
async function updateRow(table: string, id: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).update(data).eq("id", id) as unknown as MutateResult;
}

export async function createAlbum(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = { title: fd.get("title") as string, description: (fd.get("description") as string) || undefined, activityId: (fd.get("activityId") as string) || undefined, isPublished: fd.get("isPublished") !== "false" };
    const p = CreateAlbumSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };
    const { data, error } = await insertRow("albums", { title: p.data.title, description: p.data.description || null, activity_id: p.data.activityId || null, is_published: p.data.isPublished, created_by: user.id });
    if (error) throw error;
    revalidatePath("/albums");
    return { success: true, data: { id: data?.id as string } };
  } catch (e) { console.error("[createAlbum]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

export async function updateAlbum(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await (supabase.from("albums") as ReturnType<typeof supabase.from>).select("created_by").eq("id", id).single() as unknown as { data: { created_by: string } | null };
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (existing.created_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权编辑" } };

    const upd: Record<string, unknown> = {};
    const f = ["title", "description"] as const; for (const k of f) { const v = fd.get(k); if (v !== null) upd[k] = v; }
    const aid = fd.get("activityId"); if (aid !== null) upd["activity_id"] = aid || null;
    const pub = fd.get("isPublished"); if (pub !== null) upd["is_published"] = pub === "true";
    if (Object.keys(upd).length === 0) return { success: false, error: { code: "VALIDATION_ERROR", message: "至少修改一个字段" } };

    await updateRow("albums", id, upd);
    revalidatePath("/albums"); revalidatePath(`/albums/${id}`);
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateAlbum]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

export async function deleteAlbum(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await (supabase.from("albums") as ReturnType<typeof supabase.from>).select("created_by").eq("id", id).single() as unknown as { data: { created_by: string } | null };
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (existing.created_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除" } };
    await updateRow("albums", id, { deleted_at: new Date().toISOString() });
    revalidatePath("/albums");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteAlbum]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
