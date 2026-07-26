"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateNoticeSchema, UpdateNoticeSchema } from "@/lib/validations/notices";
import type { ActionResult } from "@/types/api";

export async function createNotice(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = {
      title: formData.get("title") as string,
      content: formData.get("content") as string,
      summary: (formData.get("summary") as string) || undefined,
      category: formData.get("category") as string,
      isPinned: formData.get("isPinned") === "true",
      isPublished: formData.get("isPublished") === "true",
    };
    const parsed = CreateNoticeSchema.safeParse(raw);
    if (!parsed.success) return { success: false, error: { code: "VALIDATION_ERROR", message: parsed.error.errors.map((e) => e.message).join("; ") } };

    const supabase = await createClient();
    const { data, error } = await supabase.from("notices").insert({
      title: parsed.data.title, content: parsed.data.content,
      summary: parsed.data.summary ?? null, category: parsed.data.category,
      is_pinned: parsed.data.isPinned, is_published: parsed.data.isPublished,
      published_at: parsed.data.isPublished ? new Date().toISOString() : null,
      author_id: user.id,
    }).select().single();

    if (error) throw error;
    revalidatePath("/notices");
    return { success: true, data: { id: data.id } };
  } catch (error) {
    if (error instanceof Error && error.message === "PERMISSION_DENIED") return { success: false, error: { code: "PERMISSION_DENIED", message: "仅班委和管理员可创建通知" } };
    console.error("[createNotice]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败，请稍后重试" } };
  }
}

export async function updateNotice(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = formData.get("id") as string;
    const supabase = await createClient();

    const { data: existing } = await supabase.from("notices").select("author_id, is_published").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "通知不存在" } };
    if (existing.author_id !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权修改此通知" } };

    const raw: Record<string, unknown> = {};
    const fields = ["title", "content", "summary", "category"] as const;
    for (const f of fields) { const v = formData.get(f); if (v) raw[f] = v; }
    const isPinned = formData.get("isPinned");
    if (isPinned !== null) raw["is_pinned"] = isPinned === "true";
    const isPublished = formData.get("isPublished");
    if (isPublished !== null) {
      raw["is_published"] = isPublished === "true";
      if (isPublished === "true" && !existing.is_published) raw["published_at"] = new Date().toISOString();
    }

    const parsed = UpdateNoticeSchema.safeParse({ id, ...raw });
    if (!parsed.success) return { success: false, error: { code: "VALIDATION_ERROR", message: parsed.error.errors.map((e) => e.message).join("; ") } };

    const noticeUpdate = {
      title: parsed.data.title, content: parsed.data.content,
      summary: parsed.data.summary, category: parsed.data.category,
      is_pinned: parsed.data.isPinned, is_published: parsed.data.isPublished,
      published_at:
        parsed.data.isPublished === true && !existing.is_published
          ? new Date().toISOString()
          : undefined,
    };
    const { error } = await supabase
      .from("notices")
      .update(noticeUpdate)
      .eq("id", id);
    if (error) throw error;

    revalidatePath("/notices"); revalidatePath(`/notices/${id}`);
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[updateNotice]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败，请稍后重试" } };
  }
}

export async function deleteNotice(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = formData.get("id") as string;
    const supabase = await createClient();

    const { data: existing } = await supabase.from("notices").select("author_id").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "通知不存在" } };
    if (existing.author_id !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除此通知" } };

    const { error } = await supabase
      .from("notices")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/notices");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[deleteNotice]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败，请稍后重试" } };
  }
}
