"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateResourceSchema } from "@/lib/validations/resources";
import type { ActionResult } from "@/types/api";
import type { Database } from "@/types/database";

type ResourceInsert = Database["public"]["Tables"]["resources"]["Insert"];
type ResourceUpdate = Database["public"]["Tables"]["resources"]["Update"];

export async function prepareResourceAccess(resourceId: string): Promise<ActionResult<{ type: "storage"; signedUrl: string } | { type: "external"; url: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();
    const { data: resource } = await supabase.from("resources").select("file_url").eq("id", resourceId).is("deleted_at", null).single();
    if (!resource) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };
    await supabase.rpc("record_resource_download", { p_resource_id: resourceId });
    if (!resource.file_url) return { success: false, error: { code: "NOT_FOUND", message: "该资源没有可访问的链接" } };
    if (resource.file_url.startsWith("http://") || resource.file_url.startsWith("https://")) return { success: true, data: { type: "external", url: resource.file_url } };
    const { data, error } = await supabase.storage.from("resources").createSignedUrl(resource.file_url, 60);
    if (error || !data?.signedUrl) return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成下载链接" } };
    return { success: true, data: { type: "storage", signedUrl: data.signedUrl } };
  } catch (e) { console.error("[prepareResourceAccess]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "操作失败" } }; }
}

export async function createResource(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = {
      title: fd.get("title") as string, description: (fd.get("description") as string) || undefined,
      category: (fd.get("category") as string) || undefined, tags: (fd.get("tags") as string) || undefined,
    };
    const p = CreateResourceSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    const tagArr = p.data.tags ? [...new Set(p.data.tags.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 10) : [];

    const supabase = await createClient();
    const insert: ResourceInsert = {
      title: p.data.title, description: p.data.description || null,
      category: p.data.category, tags: tagArr,
      uploaded_by: user.id,
    };
    const { data, error } = await supabase.from("resources").insert(insert).select().single();
    if (error) throw error;

    // Attach files from form (comma-separated file IDs)
    const rawIds = fd.get("fileIds");
    const fileIds = (typeof rawIds === "string" ? rawIds : "").split(",").map((s) => s.trim()).filter(Boolean);
    if (fileIds.length > 0) {
      const links = fileIds.map((fid, i) => ({ resource_id: data.id, file_id: fid, sort_order: i }));
      await supabase.from("resource_files").insert(links);
    }

    revalidatePath("/resources");
    return { success: true, data: { id: data.id } };
  } catch (e) { console.error("[createResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

export async function updateResource(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth(); const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("resources").select("uploaded_by").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };
    if (existing.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权编辑" } };

    const upd: ResourceUpdate = {};
    const textFields = ["title", "description", "category"] as const;
    for (const f of textFields) { const v = fd.get(f); if (v !== null && typeof v === "string" && v !== "") upd[f] = v; }
    const tags = fd.get("tags") as string;
    if (tags !== null) upd.tags = [...new Set(tags.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 10);
    if (Object.keys(upd).length === 0 && !fd.has("fileIds")) return { success: false, error: { code: "VALIDATION_ERROR", message: "至少修改一个字段" } };

    if (Object.keys(upd).length > 0) {
      const { error } = await supabase.from("resources").update(upd).eq("id", id);
      if (error) throw error;
    }

    // Replace attached files (delete old links, insert new)
    if (fd.has("fileIds")) {
      await supabase.from("resource_files").delete().eq("resource_id", id);
      const rawIds = fd.get("fileIds");
      const fileIds = (typeof rawIds === "string" ? rawIds : "").split(",").map((s) => s.trim()).filter(Boolean);
      if (fileIds.length > 0) {
        const links = fileIds.map((fid, i) => ({ resource_id: id, file_id: fid, sort_order: i }));
        await supabase.from("resource_files").insert(links);
      }
    }

    revalidatePath("/resources"); revalidatePath(`/resources/${id}`);
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

/** Server Action: get available files for resource attachment */
export async function getResourceFileOptions(): Promise<{ id: string; original_name: string; file_type: string; file_size: number; created_at: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("files")
    .select("id, original_name, file_type, file_size, created_at")
    .is("deleted_at", null).order("created_at", { ascending: false }).limit(200);
  return (data ?? []) as { id: string; original_name: string; file_type: string; file_size: number; created_at: string }[];
}

export async function deleteResource(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth(); const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("resources").select("uploaded_by").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };
    if (existing.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除" } };
    await supabase.from("resource_files").delete().eq("resource_id", id);
    await supabase.from("resources").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    revalidatePath("/resources");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
