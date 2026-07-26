"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { sanitizeFileName, safeStorageExtension, isBannedExtension, isAllowedMime } from "@/lib/validations/files";
import type { ActionResult } from "@/types/api";

function getTrustedMime(magic: string, declared: string): string | null {
  const signatures: Record<string, string[]> = {
    "ffd8ff": ["image/jpeg"], "89504e47": ["image/png"], "52494646": ["image/webp"],
    "25504446": ["application/pdf"], "d0cf11e0": ["application/msword", "application/vnd.ms-excel", "application/vnd.ms-powerpoint"],
    "504b0304": ["application/zip", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  };
  const mimes = signatures[magic.substring(0, 6)] ?? signatures[magic.substring(0, 8)];
  if (!mimes) return null;
  if (mimes.includes(declared)) return declared;
  if (mimes.length === 1 && mimes[0] === "application/zip" && declared.includes("officedocument")) return declared;
  return null;
}

// ============================================================
// prepareFileUpload
// ============================================================
export async function prepareFileUpload(fileName: string, fileSize: number, fileType: string): Promise<ActionResult<{ storagePath: string; bucket: "files" }>> {
  try {
    await requireRole("class_committee", "admin");
    if (!fileName || isBannedExtension(fileName)) return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "不支持该文件类型" } };
    if (!isAllowedMime(fileType)) return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "不支持的文件格式" } };
    if (fileSize > 50 * 1024 * 1024) return { success: false, error: { code: "FILE_TOO_LARGE", message: "文件不能超过50MB" } };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: { code: "AUTH_REQUIRED", message: "请先登录" } };

    const ext = safeStorageExtension(fileName);
    const now = new Date();
    const storagePath = `${user.id}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
    return { success: true, data: { storagePath, bucket: "files" } };
  } catch (e) { console.error("[prepareFileUpload]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "准备上传失败" } }; }
}

// ============================================================
// finalizeFileUpload
// ============================================================
export async function finalizeFileUpload(storagePath: string, originalName: string, fileType: string, fileSize: number, category: string, folderPath: string): Promise<ActionResult<{ id: string; name: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const supabase = await createClient();
    if (!storagePath.startsWith(`${user.id}/`)) {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "上传路径无效" } };
    }
    if (!originalName || isBannedExtension(originalName) || !isAllowedMime(fileType)) {
      return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "不支持该文件类型" } };
    }
    if (fileSize <= 0 || fileSize > 50 * 1024 * 1024) {
      return { success: false, error: { code: "FILE_TOO_LARGE", message: "文件大小无效" } };
    }

    const { data: obj, error: statError } = await supabase.storage.from("files").createSignedUrl(storagePath, 10);
    if (statError || !obj) return { success: false, error: { code: "STORAGE_ERROR", message: "文件未上传成功，请重试" } };

    const { data: headData, error: headError } = await supabase.storage.from("files").download(storagePath);
    if (headError || !headData) { await supabase.storage.from("files").remove([storagePath]); return { success: false, error: { code: "STORAGE_ERROR", message: "无法验证文件内容" } }; }
    if (headData.size !== fileSize) {
      await supabase.storage.from("files").remove([storagePath]);
      return { success: false, error: { code: "VALIDATION_ERROR", message: "文件大小与上传声明不一致" } };
    }

    const head = new Uint8Array(await headData.arrayBuffer());
    const magic = Array.from(head.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
    if (!getTrustedMime(magic, fileType)) { await supabase.storage.from("files").remove([storagePath]); return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: "文件内容与声明的类型不符" } }; }

    const { data: record, error: dbError } = await supabase.from("files").insert({
      name: sanitizeFileName(originalName), original_name: originalName,
      file_url: storagePath, file_type: fileType, file_size: fileSize,
      category, folder_path: folderPath, uploaded_by: user.id,
    }).select("id, name").single();

    if (dbError || !record) { await supabase.storage.from("files").remove([storagePath]); return { success: false, error: { code: "DATABASE_ERROR", message: "文件记录创建失败" } }; }
    revalidatePath("/files");
    return { success: true, data: { id: record.id, name: record.name } };
  } catch (e) { console.error("[finalizeFileUpload]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "文件保存失败" } }; }
}

// ============================================================
// getSignedFileUrl
// ============================================================
export async function getSignedFileUrl(fileId: string): Promise<ActionResult<{ signedUrl: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();
    const { data: file } = await supabase.from("files").select("file_url").eq("id", fileId).is("deleted_at", null).single();
    if (!file) return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };
    const { data, error } = await supabase.storage.from("files").createSignedUrl(file.file_url, 60);
    if (error || !data?.signedUrl) return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成下载链接" } };
    return { success: true, data: { signedUrl: data.signedUrl } };
  } catch (e) { console.error("[getSignedFileUrl]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "下载失败" } }; }
}

// ============================================================
// getSignedCourseFileUrl
// ============================================================
export async function getSignedCourseFileUrl(fileId: string): Promise<ActionResult<{ signedUrl: string }>> {
  try {
    await requireAuth();
    const supabase = await createClient();
    const { data: file } = await supabase.from("course_files").select("file_url").eq("id", fileId).is("deleted_at", null).single();
    if (!file) return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };
    const { data, error } = await supabase.storage.from("course-files").createSignedUrl(file.file_url, 60);
    if (error || !data?.signedUrl) return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成下载链接" } };
    return { success: true, data: { signedUrl: data.signedUrl } };
  } catch (e) { console.error("[getSignedCourseFileUrl]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "下载失败" } }; }
}

// ============================================================
// deleteFile
// ============================================================
export async function deleteFile(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    if (!id) return { success: false, error: { code: "VALIDATION_ERROR", message: "缺少文件ID" } };
    const supabase = await createClient();

    const { data: file } = await supabase.from("files").select("uploaded_by").eq("id", id).single();
    if (!file) return { success: false, error: { code: "NOT_FOUND", message: "文件不存在" } };
    if (file.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除此文件" } };

    const { error } = await supabase
      .from("files")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/files");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteFile]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
