"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateNoticeSchema, UpdateNoticeSchema } from "@/lib/validations/notices";
import type { ActionResult } from "@/types/api";

// --- Helpers — bridge supabase-js Database type resolution ---
// The `any` casts below are necessary because supabase-js v2 generic resolution
// does not fully resolve our hand-written Database types (TASK-003).
// These will be removed once `supabase gen types` is run against a live instance.

type QueryResult<T> = Promise<{ data: T | null; error: Error | null }>;
type MutateResult = Promise<{ error: Error | null }>;

async function selectOne(table: string, id: string, columns = "*") {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).select(columns).eq("id", id).single() as unknown as QueryResult<Record<string, unknown>>;
}

async function insertRow(table: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).insert(data).select().single() as unknown as QueryResult<Record<string, unknown>>;
}

async function updateRow(table: string, id: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).update(data).eq("id", id) as unknown as MutateResult;
}

// ============================================================
// createNotice
// ============================================================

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
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return { success: false, error: { code: "VALIDATION_ERROR", message: msg } };
    }

    const { data, error } = await insertRow("notices", {
      title: parsed.data.title,
      content: parsed.data.content,
      summary: parsed.data.summary ?? null,
      category: parsed.data.category,
      is_pinned: parsed.data.isPinned,
      is_published: parsed.data.isPublished,
      published_at: parsed.data.isPublished ? new Date().toISOString() : null,
      author_id: user.id,
    });

    if (error) throw error;

    revalidatePath("/notices");
    return { success: true, data: { id: data?.id as string } };
  } catch (error) {
    if (error instanceof Error && error.message === "PERMISSION_DENIED") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "仅班委和管理员可创建通知" } };
    }
    console.error("[createNotice]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败，请稍后重试" } };
  }
}

// ============================================================
// updateNotice
// ============================================================

export async function updateNotice(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = formData.get("id") as string;

    // Ownership check — load existing
    const { data: existing } = await selectOne("notices", id, "author_id");
    if (!existing) {
      return { success: false, error: { code: "NOT_FOUND", message: "通知不存在" } };
    }
    if (existing["author_id"] !== user.id && user.role !== "admin") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "无权修改此通知" } };
    }

    const raw: Record<string, unknown> = {};
    const title = formData.get("title");
    const content = formData.get("content");
    const summary = formData.get("summary");
    const category = formData.get("category");
    const isPinned = formData.get("isPinned");
    const isPublished = formData.get("isPublished");

    if (title) raw["title"] = title;
    if (content) raw["content"] = content;
    if (summary !== null) raw["summary"] = summary || null;
    if (category) raw["category"] = category;
    if (isPinned !== null) raw["is_pinned"] = isPinned === "true";
    if (isPublished !== null) {
      raw["is_published"] = isPublished === "true";
      // Only update published_at when transitioning to published
      // (from draft or from unpublished). Keeps original published_at
      // when editing already-published notices.
      if (isPublished === "true" && !existing["is_published"]) {
        raw["published_at"] = new Date().toISOString();
      }
    }

    const parsed = UpdateNoticeSchema.safeParse({ id, ...raw });
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return { success: false, error: { code: "VALIDATION_ERROR", message: msg } };
    }

    const { error } = await updateRow("notices", id, {
      title: parsed.data.title,
      content: parsed.data.content,
      summary: parsed.data.summary,
      category: parsed.data.category,
      is_pinned: parsed.data.isPinned,
      is_published: parsed.data.isPublished,
      published_at: parsed.data.isPublished ? new Date().toISOString() : undefined,
    });

    if (error) throw error;

    revalidatePath("/notices");
    revalidatePath(`/notices/${id}`);
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[updateNotice]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败，请稍后重试" } };
  }
}

// ============================================================
// deleteNotice (soft delete)
// ============================================================

export async function deleteNotice(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = formData.get("id") as string;

    const { data: existing } = await selectOne("notices", id, "author_id");
    if (!existing) {
      return { success: false, error: { code: "NOT_FOUND", message: "通知不存在" } };
    }
    if (existing["author_id"] !== user.id && user.role !== "admin") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除此通知" } };
    }

    const { error } = await updateRow("notices", id, {
      deleted_at: new Date().toISOString(),
    });

    if (error) throw error;

    revalidatePath("/notices");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[deleteNotice]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败，请稍后重试" } };
  }
}
