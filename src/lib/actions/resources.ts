"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateResourceSchema } from "@/lib/validations/resources";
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

// Atomic download increment via RPC
export async function recordDownload(resourceId: string): Promise<void> {
  try {
    const supabase = await createClient();
    await (supabase.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<unknown>)("record_resource_download", { p_resource_id: resourceId });
  } catch { /* silent fail — best effort */ }
}

export async function createResource(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = {
      title: fd.get("title") as string,
      description: (fd.get("description") as string) || undefined,
      category: (fd.get("category") as string) || undefined,
      tags: (fd.get("tags") as string) || undefined,
      fileUrl: (fd.get("fileUrl") as string) || undefined,
      fileType: (fd.get("fileType") as string) || undefined,
      fileSize: fd.get("fileSize") ? Number(fd.get("fileSize")) : undefined,
      externalUrl: (fd.get("externalUrl") as string) || undefined,
    };
    const p = CreateResourceSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    // Validate external URL security
    if (p.data.externalUrl) {
      try { const u = new URL(p.data.externalUrl); if (!["http:", "https:"].includes(u.protocol)) return { success: false, error: { code: "VALIDATION_ERROR", message: "仅支持 HTTP/HTTPS 链接" } }; } catch { return { success: false, error: { code: "VALIDATION_ERROR", message: "链接格式不正确" } }; }
    }

    // Parse tags: comma-separated → array, trim, dedupe, limit
    const tagArr = p.data.tags ? [...new Set(p.data.tags.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 10) : [];

    const { data, error } = await insertRow("resources", {
      title: p.data.title, description: p.data.description || null,
      category: p.data.category, tags: tagArr,
      file_url: p.data.fileUrl || null, file_type: p.data.fileType || null, file_size: p.data.fileSize ?? null,
      uploaded_by: user.id,
    });
    if (error) throw error;
    revalidatePath("/resources");
    return { success: true, data: { id: data?.id as string } };
  } catch (e) { console.error("[createResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

export async function updateResource(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await (supabase.from("resources") as ReturnType<typeof supabase.from>).select("uploaded_by").eq("id", id).single() as unknown as { data: { uploaded_by: string } | null };
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };
    if (existing.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权编辑" } };

    const upd: Record<string, unknown> = {};
    const fields = ["title", "description", "category", "fileType", "fileSize", "fileUrl", "externalUrl"] as const;
    for (const f of fields) { const v = fd.get(f); if (v !== null) upd[f] = v || null; }
    const tags = fd.get("tags") as string;
    if (tags !== null) upd["tags"] = [...new Set(tags.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 10);
    if (Object.keys(upd).length === 0) return { success: false, error: { code: "VALIDATION_ERROR", message: "至少修改一个字段" } };

    await updateRow("resources", id, upd);
    revalidatePath("/resources"); revalidatePath(`/resources/${id}`);
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

export async function deleteResource(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await (supabase.from("resources") as ReturnType<typeof supabase.from>).select("uploaded_by").eq("id", id).single() as unknown as { data: { uploaded_by: string } | null };
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };
    if (existing.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除" } };
    await updateRow("resources", id, { deleted_at: new Date().toISOString() });
    revalidatePath("/resources");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
