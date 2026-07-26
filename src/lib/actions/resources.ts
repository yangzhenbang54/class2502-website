"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import {
  CreateResourceSchema,
  UpdateResourceSchema,
} from "@/lib/validations/resources";
import type { ActionResult } from "@/types/api";
import type { Database } from "@/types/database";

type ResourceInsert = Database["public"]["Tables"]["resources"]["Insert"];
type ResourceUpdate = Database["public"]["Tables"]["resources"]["Update"];

async function resolveResourceTarget(
  fileId?: string,
  externalUrl?: string
): Promise<Pick<ResourceInsert, "file_url" | "file_type" | "file_size">> {
  if (fileId) {
    const supabase = await createClient();
    const { data: file, error } = await supabase
      .from("files")
      .select("id, file_type, file_size")
      .eq("id", fileId)
      .is("deleted_at", null)
      .single();
    if (error || !file) throw new Error("RESOURCE_FILE_NOT_FOUND");
    return {
      file_url: `file:${file.id}`,
      file_type: file.file_type,
      file_size: file.file_size,
    };
  }
  if (externalUrl) {
    return {
      file_url: externalUrl,
      file_type: "external/url",
      file_size: null,
    };
  }
  return { file_url: null, file_type: null, file_size: null };
}

export async function prepareResourceAccess(resourceId: string): Promise<ActionResult<{ type: "storage"; signedUrl: string } | { type: "external"; url: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();
    const { data: resource } = await supabase.from("resources").select("file_url").eq("id", resourceId).is("deleted_at", null).single();
    if (!resource) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };

    if (!resource.file_url) return { success: false, error: { code: "NOT_FOUND", message: "该资源没有可访问的链接" } };
    let result:
      | { type: "storage"; signedUrl: string }
      | { type: "external"; url: string };

    if (
      resource.file_url.startsWith("http://") ||
      resource.file_url.startsWith("https://")
    ) {
      const url = new URL(resource.file_url);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return { success: false, error: { code: "VALIDATION_ERROR", message: "资源链接不安全" } };
      }
      result = { type: "external", url: url.toString() };
    } else if (resource.file_url.startsWith("file:")) {
      const fileId = resource.file_url.slice("file:".length);
      const { data: file, error: fileError } = await supabase
        .from("files")
        .select("file_url")
        .eq("id", fileId)
        .is("deleted_at", null)
        .single();
      if (fileError || !file) {
        return { success: false, error: { code: "NOT_FOUND", message: "关联文件不存在" } };
      }
      const { data, error } = await supabase.storage
        .from("files")
        .createSignedUrl(file.file_url, 60);
      if (error || !data?.signedUrl) {
        return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成下载链接" } };
      }
      result = { type: "storage", signedUrl: data.signedUrl };
    } else {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "旧资源路径不受信任，请重新选择文件" } };
    }

    const { error: countError } = await supabase.rpc(
      "record_resource_download",
      { p_resource_id: resourceId }
    );
    if (countError) console.error("[record_resource_download]", countError);
    return { success: true, data: result };
  } catch (e) { console.error("[prepareResourceAccess]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "操作失败" } }; }
}

export async function createResource(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = {
      title: fd.get("title") as string, description: (fd.get("description") as string) || undefined,
      category: (fd.get("category") as string) || undefined, tags: (fd.get("tags") as string) || undefined,
      fileId: (fd.get("fileId") as string) || undefined,
      externalUrl: (fd.get("externalUrl") as string) || undefined,
    };
    const p = CreateResourceSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    const tagArr = p.data.tags ? [...new Set(p.data.tags.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 10) : [];

    const target = await resolveResourceTarget(
      p.data.fileId || undefined,
      p.data.externalUrl || undefined
    );
    const insert: ResourceInsert = {
      title: p.data.title, description: p.data.description || null,
      category: p.data.category, tags: tagArr,
      ...target,
      uploaded_by: user.id,
    };
    const supabase = await createClient();
    const { data, error } = await supabase.from("resources").insert(insert).select().single();
    if (error) throw error;
    revalidatePath("/resources");
    return { success: true, data: { id: data.id } };
  } catch (e) { console.error("[createResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

export async function updateResource(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const raw = {
      id: fd.get("id") as string,
      title: fd.get("title") as string,
      description: (fd.get("description") as string) || "",
      category: fd.get("category") as string,
      tags: (fd.get("tags") as string) || "",
      fileId: (fd.get("fileId") as string) || "",
      externalUrl: (fd.get("externalUrl") as string) || "",
    };
    const parsed = UpdateResourceSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.errors.map((error) => error.message).join("; "),
        },
      };
    }
    const id = parsed.data.id;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("resources").select("uploaded_by").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };
    if (existing.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权编辑" } };

    const target = await resolveResourceTarget(
      parsed.data.fileId || undefined,
      parsed.data.externalUrl || undefined
    );
    const upd: ResourceUpdate = {
      title: parsed.data.title,
      description: parsed.data.description || null,
      category: parsed.data.category,
      tags: parsed.data.tags
        ? [...new Set(parsed.data.tags.split(",").map((tag) => tag.trim()).filter(Boolean))].slice(0, 10)
        : [],
      ...target,
    };

    const { error } = await supabase
      .from("resources")
      .update(upd)
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/resources"); revalidatePath(`/resources/${id}`);
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

export async function deleteResource(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { data: existing } = await supabase.from("resources").select("uploaded_by").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "资源不存在" } };
    if (existing.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除" } };
    const { error } = await supabase
      .from("resources")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/resources");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteResource]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
