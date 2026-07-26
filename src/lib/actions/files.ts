"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { sanitizeFileName, isBannedExtension, isAllowedMime } from "@/lib/validations/files";
import type { ActionResult } from "@/types/api";

/** Magic bytes → trusted MIME type. Only returns a value if magic bytes match the declared type. */
function getTrustedMime(magic: string, declared: string): string | null {
  const signatures: Record<string, string[]> = {
    "ffd8ff": ["image/jpeg"],
    "89504e47": ["image/png"],
    "52494646": ["image/webp"],
    "25504446": ["application/pdf"],
    "d0cf11e0": ["application/msword", "application/vnd.ms-excel", "application/vnd.ms-powerpoint"],
    "504b0304": ["application/zip", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  };
  const mimes = signatures[magic.substring(0, 6)] ?? signatures[magic.substring(0, 8)];
  if (!mimes) return null;
  // Magic bytes may match a family (e.g. ZIP-based Office files). Trust if declared falls within the family.
  if (mimes.includes(declared)) return declared;
  if (mimes.length === 1 && mimes[0] === "application/zip" && declared.includes("officedocument")) return declared;
  return null;
}

type MutateResult = Promise<{ error: Error | null }>;

async function updateRow(table: string, id: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).update(data).eq("id", id) as unknown as MutateResult;
}

// ============================================================
// prepareFileUpload — validates and returns controlled upload path
// ============================================================

interface PrepareResult {
  storagePath: string;
  bucket: "files";
}

export async function prepareFileUpload(
  fileName: string,
  fileSize: number,
  fileType: string
): Promise<ActionResult<PrepareResult>> {
  try {
    await requireRole("class_committee", "admin");

    if (!fileName || isBannedExtension(fileName)) {
      return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "不支持该文件类型" } };
    }
    if (!isAllowedMime(fileType)) {
      return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "不支持的文件格式" } };
    }
    if (fileSize > 50 * 1024 * 1024) {
      return { success: false, error: { code: "FILE_TOO_LARGE", message: "文件不能超过50MB" } };
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: { code: "AUTH_REQUIRED", message: "请先登录" } };

    const safeName = sanitizeFileName(fileName);
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const storagePath = `${user.id}/${year}/${month}/${crypto.randomUUID()}/${safeName}`;

    return { success: true, data: { storagePath, bucket: "files" } };
  } catch (error) {
    console.error("[prepareFileUpload]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "准备上传失败" } };
  }
}

// ============================================================
// finalizeFileUpload — verify storage object + insert DB record
// ============================================================

export async function finalizeFileUpload(
  storagePath: string,
  originalName: string,
  fileType: string,
  fileSize: number,
  category: string,
  folderPath: string
): Promise<ActionResult<{ id: string; name: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");

    const supabase = await createClient();

    // Verify storage object exists + validate on server side
    const { data: obj, error: statError } = await supabase.storage
      .from("files")
      .createSignedUrl(storagePath, 10);

    if (statError || !obj) {
      return { success: false, error: { code: "STORAGE_ERROR", message: "文件未上传成功，请重试" } };
    }

    // Download a small head to verify content
    const { data: headData, error: headError } = await supabase.storage
      .from("files")
      .download(storagePath);

    if (headError || !headData) {
      await supabase.storage.from("files").remove([storagePath]);
      return { success: false, error: { code: "STORAGE_ERROR", message: "无法验证文件内容" } };
    }

    // Verify magic bytes (first 4 bytes)
    const head = new Uint8Array(await headData.arrayBuffer());
    const magic = Array.from(head.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");

    const trustedType = getTrustedMime(magic, fileType);
    if (!trustedType) {
      await supabase.storage.from("files").remove([storagePath]);
      return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "文件内容与声明的类型不符" } };
    }

    const safeName = sanitizeFileName(originalName);

    const { data: record, error: dbError } = await (supabase.from("files") as ReturnType<typeof supabase.from>)
      .insert({
        name: safeName,
        original_name: originalName,
        file_url: storagePath,
        file_type: fileType,
        file_size: fileSize,
        category,
        folder_path: folderPath,
        uploaded_by: user.id,
      })
      .select("id, name")
      .single() as unknown as { data: { id: string; name: string } | null; error: Error | null };

    if (dbError || !record) {
      // Compensate: remove orphan storage object
      await supabase.storage.from("files").remove([storagePath]);
      return { success: false, error: { code: "DATABASE_ERROR", message: "文件记录创建失败" } };
    }

    revalidatePath("/files");
    return { success: true, data: { id: record.id, name: record.name } };
  } catch (error) {
    console.error("[finalizeFileUpload]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "文件保存失败" } };
  }
}

// ============================================================
// getSignedFileUrl — accepts fileId, queries bucket+path from DB
// ============================================================

export async function getSignedFileUrl(
  fileId: string
): Promise<ActionResult<{ signedUrl: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();

    // Look up file record — trusted source for bucket and path
    const { data: file } = await (supabase.from("files") as ReturnType<typeof supabase.from>)
      .select("file_url")
      .eq("id", fileId)
      .is("deleted_at", null)
      .single() as unknown as { data: { file_url: string } | null; error: Error | null };

    if (!file) {
      return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };
    }

    const { data, error } = await supabase.storage
      .from("files")
      .createSignedUrl(file.file_url, 60);

    if (error || !data?.signedUrl) {
      return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成下载链接" } };
    }

    return { success: true, data: { signedUrl: data.signedUrl } };
  } catch (error) {
    console.error("[getSignedFileUrl]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "下载失败" } };
  }
}

// ============================================================
// getSignedCourseFileUrl — accepts fileId, queries course_files
// ============================================================

export async function getSignedCourseFileUrl(
  fileId: string
): Promise<ActionResult<{ signedUrl: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();

    const { data: file } = await (supabase.from("course_files") as ReturnType<typeof supabase.from>)
      .select("file_url")
      .eq("id", fileId)
      .is("deleted_at", null)
      .single() as unknown as { data: { file_url: string } | null; error: Error | null };

    if (!file) {
      return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };
    }

    const { data, error } = await supabase.storage
      .from("course-files")
      .createSignedUrl(file.file_url, 60);

    if (error || !data?.signedUrl) {
      return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成下载链接" } };
    }

    return { success: true, data: { signedUrl: data.signedUrl } };
  } catch (error) {
    console.error("[getSignedCourseFileUrl]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "下载失败" } };
  }
}

// ============================================================
// deleteFile — soft delete (hides record, preserves storage object)
// Storage objects cleaned up by admin periodically (V2)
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

    const { data: file } = await (supabase.from("files") as ReturnType<typeof supabase.from>)
      .select("uploaded_by")
      .eq("id", id)
      .single() as unknown as { data: { uploaded_by: string } | null; error: Error | null };

    if (!file) return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };
    if (file.uploaded_by !== user.id && user.role !== "admin") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除此文件" } };
    }

    // Soft delete only — preserves storage object for recovery
    const { error: dbError } = await updateRow("files", id, { deleted_at: new Date().toISOString() });
    if (dbError) throw dbError;

    revalidatePath("/files");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[deleteFile]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } };
  }
}
