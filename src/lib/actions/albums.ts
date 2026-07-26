"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateAlbumSchema } from "@/lib/validations/albums";
import type { ActionResult } from "@/types/api";
import type { Database } from "@/types/database";

type AlbumInsert = Database["public"]["Tables"]["albums"]["Insert"];
type AlbumUpdate = Database["public"]["Tables"]["albums"]["Update"];

export async function createAlbum(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = { title: fd.get("title") as string, description: (fd.get("description") as string) || undefined, activityId: (fd.get("activityId") as string) || undefined, isPublished: fd.get("isPublished") !== "false" };
    const p = CreateAlbumSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    const insert: AlbumInsert = { title: p.data.title, description: p.data.description || null, activity_id: p.data.activityId || null, is_published: p.data.isPublished, created_by: user.id };
    const supabase = await createClient();
    const { data, error } = await supabase.from("albums").insert(insert).select().single();
    if (error) throw error;
    revalidatePath("/albums");
    return { success: true, data: { id: data.id } };
  } catch (e) { console.error("[createAlbum]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

export async function updateAlbum(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("albums").select("created_by").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (existing.created_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权编辑" } };

    const upd: AlbumUpdate = {};
    const fields = ["title", "description"] as const;
    for (const f of fields) { const v = fd.get(f); if (v !== null) (upd as Record<string, unknown>)[f] = v; }
    const aid = fd.get("activityId"); if (aid !== null) (upd as Record<string, unknown>)["activity_id"] = aid || null;
    const pub = fd.get("isPublished"); if (pub !== null) (upd as Record<string, unknown>)["is_published"] = pub === "true";
    if (Object.keys(upd as Record<string, unknown>).length === 0) return { success: false, error: { code: "VALIDATION_ERROR", message: "至少修改一个字段" } };

    const { error } = await supabase
      .from("albums")
      .update(upd)
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/albums"); revalidatePath(`/albums/${id}`);
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateAlbum]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

export async function deleteAlbum(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("albums").select("created_by").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (existing.created_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除" } };
    const { error } = await supabase
      .from("albums")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/albums");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteAlbum]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
