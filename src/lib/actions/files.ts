"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { sanitizeFileName, isBannedExtension, isAllowedMime } from "@/lib/validations/files";
import type { ActionResult } from "@/types/api";

type MutateResult = Promise<{ error: Error | null }>;

async function updateRow(table: string, id: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).update(data).eq("id", id) as unknown as MutateResult;
}

// ============================================================
// Upload file (Server Action — passes file through FormData)
// ============================================================

export async function uploadFile(
  _prevState: ActionResult<{ id: string; name: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string; name: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");

    const file = formData.get("file") as File;
    if (!file || !(file instanceof File)) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "请选择文件" } };
    }

    // Validate metadata
    const rawName = file.name;
    if (!rawName || isBannedExtension(rawName)) {
      return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "不支持该文件类型" } };
    }
    if (!isAllowedMime(file.type)) {
      return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "不支持的文件格式" } };
    }
    if (file.size > 50 * 1024 * 1024) {
      return { success: false, error: { code: "FILE_TOO_LARGE", message: "文件不能超过50MB" } };
    }

    const safeName = sanitizeFileName(rawName);
    const category = (formData.get("category") as string) || "other";
    const folderPath = (formData.get("folderPath") as string) || "/";

    // Generate controlled storage path: files/{userId}/{uuid}/{safeName}
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const storagePath = `files/${user.id}/${year}/${month}/${crypto.randomUUID()}/${safeName}`;

    const supabase = await createClient();

    // Upload to private bucket
    const { error: uploadError } = await supabase.storage
      .from("files")
      .upload(storagePath, file, { upsert: false, contentType: file.type });

    if (uploadError) {
      return { success: false, error: { code: "STORAGE_ERROR", message: "文件上传失败，请重试" } };
    }

    // Get the storage path (we store the path, NOT a public URL)
    // Insert metadata
    const { data: record, error: dbError } = await (supabase.from("files") as ReturnType<typeof supabase.from>)
      .insert({
        name: safeName,
        original_name: rawName,
        file_url: storagePath,
        file_type: file.type,
        file_size: file.size,
        category,
        folder_path: folderPath,
        uploaded_by: user.id,
      })
      .select("id, name")
      .single() as unknown as { data: { id: string; name: string } | null; error: Error | null };

    if (dbError || !record) {
      // Compensate: clean up orphan storage object
      await supabase.storage.from("files").remove([storagePath]);
      return { success: false, error: { code: "DATABASE_ERROR", message: "文件记录创建失败" } };
    }

    revalidatePath("/files");
    return { success: true, data: { id: record.id, name: record.name } };
  } catch (error) {
    if (error instanceof Error && error.message === "PERMISSION_DENIED") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "仅班委和管理员可上传文件" } };
    }
    console.error("[uploadFile]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "上传失败，请稍后重试" } };
  }
}

// ============================================================
// Generate signed download URL (short-lived, never stored in DB)
// ============================================================

export async function getSignedDownloadUrl(
  bucket: "files" | "course-files",
  storagePath: string
): Promise<ActionResult<{ signedUrl: string }>> {
  try {
    await requireAuth();

    // Verify the file record exists and user can access it
    const supabase = await createClient();

    if (bucket === "files") {
      const { data } = await supabase
        .from("files")
        .select("id")
        .eq("file_url", storagePath)
        .is("deleted_at", null)
        .single();
      if (!data) return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };
    }

    // Generate signed URL — valid for 60 seconds
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, 60);

    if (error || !data?.signedUrl) {
      return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成下载链接" } };
    }

    return { success: true, data: { signedUrl: data.signedUrl } };
  } catch (error) {
    console.error("[getSignedDownloadUrl]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "下载失败，请稍后重试" } };
  }
}

// ============================================================
// Delete file (soft delete + storage cleanup)
// ============================================================

export async function deleteFile(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = formData.get("id") as string;
    if (!id) return { success: false, error: { code: "VALIDATION_ERROR", message: "缺少文件ID" } };

    const supabase = await createClient();

    // Load file record
    const { data: file } = await (supabase.from("files") as ReturnType<typeof supabase.from>)
      .select("file_url, uploaded_by")
      .eq("id", id)
      .single() as unknown as {
        data: { file_url: string; uploaded_by: string } | null;
        error: Error | null;
      };

    if (!file) return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };

    // Ownership check
    if (file.uploaded_by !== user.id && user.role !== "admin") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除此文件" } };
    }

    // Soft delete DB record
    const { error: dbError } = await updateRow("files", id, {
      deleted_at: new Date().toISOString(),
    });

    // Try to remove from storage (best effort — DB soft delete is the primary operation)
    const { error: storageError } = await supabase.storage.from("files").remove([file.file_url]);
    if (storageError) {
      console.warn("[deleteFile] Storage cleanup failed, DB soft delete succeeded:", storageError.message);
    }

    if (dbError) throw dbError;

    revalidatePath("/files");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[deleteFile]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败，请稍后重试" } };
  }
}
