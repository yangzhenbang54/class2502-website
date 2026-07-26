"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { sanitizeFileName, isBannedExtension } from "@/lib/validations/files";
import type { ActionResult } from "@/types/api";
import type { Database } from "@/types/database";

type PhotoInsert = Database["public"]["Tables"]["photos"]["Insert"];

const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 6 * 1024 * 1024;
const MAX_PHOTOS_PER_BATCH = 10;

function getTrustedImageMime(magic: string): string | null {
  if (magic.startsWith("ffd8ff")) return "image/jpeg";
  if (magic.startsWith("89504e47")) return "image/png";
  if (magic.startsWith("52494646")) return "image/webp";
  return null;
}

export async function preparePhotoUploads(albumId: string, files: { name: string; size: number; type: string }[]) {
  try {
    const user = await requireRole("class_committee", "admin");
    if (files.length > MAX_PHOTOS_PER_BATCH) return { success: false, error: { code: "VALIDATION_ERROR", message: `一次最多上传${MAX_PHOTOS_PER_BATCH}张照片` } };

    const supabase = await createClient();
    const { data: album } = await supabase.from("albums").select("id, created_by").eq("id", albumId).single();
    if (!album) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (user.role !== "admin" && album.created_by !== user.id) {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "只能向自己创建的相册上传照片" } };
    }

    const paths: { storagePath: string; name: string; size: number; type: string }[] = [];
    for (const f of files) {
      if (!ALLOWED_PHOTO_TYPES.includes(f.type)) return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: `${f.name}: 不支持的图片格式` } };
      if (f.size > MAX_PHOTO_SIZE) return { success: false, error: { code: "FILE_TOO_LARGE", message: `${f.name}: 图片不能超过6MB` } };
      if (isBannedExtension(f.name)) return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: `${f.name}: 不支持的文件类型` } };
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "jpg";
      paths.push({ storagePath: `${user.id}/${albumId}/${crypto.randomUUID()}.${ext}`, name: sanitizeFileName(f.name), size: f.size, type: f.type });
    }
    return { success: true, data: { paths, bucket: "photos" as const } };
  } catch (e) { console.error("[preparePhotoUploads]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "准备上传失败" } }; }
}

export async function finalizePhotoUploads(albumId: string, uploads: { storagePath: string; name: string; size: number; type: string }[]) {
  try {
    const user = await requireRole("class_committee", "admin");
    const supabase = await createClient();
    const { data: album } = await supabase
      .from("albums")
      .select("created_by")
      .eq("id", albumId)
      .is("deleted_at", null)
      .single();
    if (!album) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (user.role !== "admin" && album.created_by !== user.id) {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "只能向自己创建的相册上传照片" } };
    }
    const results: { id: string; url: string }[] = [];
    const errors: string[] = [];

    for (const u of uploads) {
      try {
        const expectedPrefix = `${user.id}/${albumId}/`;
        if (!u.storagePath.startsWith(expectedPrefix)) {
          errors.push(`${u.name}: 上传路径无效`);
          continue;
        }
        const { data: headData, error: headError } = await supabase.storage.from("photos").download(u.storagePath);
        if (headError || !headData) { await supabase.storage.from("photos").remove([u.storagePath]); errors.push(`${u.name}: 无法验证文件`); continue; }
        const head = new Uint8Array(await headData.arrayBuffer());
        const magic = Array.from(head.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
        if (getTrustedImageMime(magic) !== u.type) { await supabase.storage.from("photos").remove([u.storagePath]); errors.push(`${u.name}: 文件内容与声明类型不符`); continue; }

        const insert: PhotoInsert = { album_id: albumId, title: u.name, url: u.storagePath, file_size: u.size, uploaded_by: user.id };
        const { data: record, error: dbError } = await supabase.from("photos").insert(insert).select("id, url").single();
        if (dbError || !record) { await supabase.storage.from("photos").remove([u.storagePath]); errors.push(`${u.name}: 保存失败`); continue; }
        results.push(record);
      } catch { await supabase.storage.from("photos").remove([u.storagePath]).catch(() => {}); errors.push(`${u.name}: 处理失败`); }
    }

    if (results.length > 0) {
      const { error: countError } = await supabase.rpc(
        "maintain_album_photo_count",
        { p_album_id: albumId }
      );
      if (countError) throw countError;
    }
    return { success: true, data: { photos: results, errors: errors.length > 0 ? errors : undefined } };
  } catch (e) { console.error("[finalizePhotoUploads]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "保存失败" } }; }
}

export async function getPhotoSignedUrl(photoId: string, transform?: { width: number; height: number }): Promise<ActionResult<{ signedUrl: string }>> {
  try {
    const user = await requireAuth();
    const supabase = await createClient();
    const { data: photo } = await supabase.from("photos").select("url, album_id").eq("id", photoId).single();
    if (!photo) return { success: false, error: { code: "NOT_FOUND", message: "照片不存在" } };

    const { data: album } = await supabase.from("albums").select("is_published, deleted_at").eq("id", photo.album_id).single();
    if (!album || album.deleted_at) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (user.role === "student" && !album.is_published) return { success: false, error: { code: "PERMISSION_DENIED", message: "无权查看" } };

    const { data, error } = await supabase.storage.from("photos").createSignedUrl(photo.url, transform ? 600 : 60, transform ? { transform: { width: transform.width, height: transform.height, resize: "cover" as const } } as Record<string, unknown> : undefined);
    if (error || !data?.signedUrl) return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成链接" } };
    return { success: true, data: { signedUrl: data.signedUrl } };
  } catch (e) { console.error("[getPhotoSignedUrl]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "操作失败" } }; }
}

export async function deletePhoto(photoId: string): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const supabase = await createClient();
    const { data: photo } = await supabase.from("photos").select("url, uploaded_by, album_id").eq("id", photoId).single();
    if (!photo) return { success: false, error: { code: "NOT_FOUND", message: "照片不存在" } };
    if (photo.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除" } };

    const { error: deleteError } = await supabase
      .from("photos")
      .delete()
      .eq("id", photoId);
    if (deleteError) throw deleteError;

    const { error: storageError } = await supabase.storage
      .from("photos")
      .remove([photo.url]);
    if (storageError) {
      console.error("[deletePhoto storage cleanup]", storageError);
    }

    const { error: countError } = await supabase.rpc(
      "maintain_album_photo_count",
      { p_album_id: photo.album_id }
    );
    if (countError) throw countError;
    return { success: true, data: undefined };
  } catch (e) { console.error("[deletePhoto]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
