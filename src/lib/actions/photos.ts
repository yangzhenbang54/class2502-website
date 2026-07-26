"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { sanitizeFileName, isBannedExtension } from "@/lib/validations/files";
import type { ActionResult } from "@/types/api";

const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 6 * 1024 * 1024;  // 6MB — standard upload limit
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

    // Verify album exists and user has permission
    const supabase = await createClient();
    const { data: album } = await (supabase.from("albums") as ReturnType<typeof supabase.from>).select("id, created_by").eq("id", albumId).single() as unknown as { data: { id: string; created_by: string } | null };
    if (!album) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };

    const paths: { storagePath: string; name: string; size: number; type: string }[] = [];
    for (const f of files) {
      if (!ALLOWED_PHOTO_TYPES.includes(f.type)) return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: `${f.name}: 不支持的图片格式` } };
      if (f.size > MAX_PHOTO_SIZE) return { success: false, error: { code: "FILE_TOO_LARGE", message: `${f.name}: 图片不能超过10MB` } };
      if (isBannedExtension(f.name)) return { success: false, error: { code: "FILE_TYPE_NOT_ALLOWED", message: `${f.name}: 不支持的文件类型` } };
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const safeName = sanitizeFileName(f.name);
      paths.push({ storagePath: `${user.id}/${albumId}/${crypto.randomUUID()}.${ext}`, name: safeName, size: f.size, type: f.type });
    }
    return { success: true, data: { paths, bucket: "photos" as const } };
  } catch (e) {
    console.error("[preparePhotoUploads]", e);
    return { success: false, error: { code: "DATABASE_ERROR", message: "准备上传失败" } };
  }
}

export async function finalizePhotoUploads(albumId: string, uploads: { storagePath: string; name: string; size: number; type: string }[]) {
  try {
    const user = await requireRole("class_committee", "admin");
    const supabase = await createClient();

    const results: { id: string; url: string }[] = [];
    const errors: string[] = [];

    for (const u of uploads) {
      try {
        // Download file head for magic bytes check
        const { data: headData, error: headError } = await supabase.storage.from("photos").download(u.storagePath);
        if (headError || !headData) { await supabase.storage.from("photos").remove([u.storagePath]); errors.push(`${u.name}: 无法验证文件`); continue; }

        const head = new Uint8Array(await headData.arrayBuffer());
        const magic = Array.from(head.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
        const trusted = getTrustedImageMime(magic);
        if (!trusted) { await supabase.storage.from("photos").remove([u.storagePath]); errors.push(`${u.name}: 文件内容与声明类型不符`); continue; }

        const { data: record, error: dbError } = await (supabase.from("photos") as ReturnType<typeof supabase.from>)
          .insert({ album_id: albumId, title: u.name, url: u.storagePath, file_size: u.size, uploaded_by: user.id })
          .select("id, url").single() as unknown as { data: { id: string; url: string } | null; error: Error | null };

        if (dbError || !record) { await supabase.storage.from("photos").remove([u.storagePath]); errors.push(`${u.name}: 保存失败`); continue; }
        results.push(record);
      } catch { await supabase.storage.from("photos").remove([u.storagePath]).catch(() => {}); errors.push(`${u.name}: 处理失败`); }
    }

    // Update album photo count
    if (results.length > 0) {
      const { count } = await supabase.from("photos").select("id", { count: "exact", head: true }).eq("album_id", albumId);
      const { data: first } = await supabase.from("photos").select("url").eq("album_id", albumId).order("sort_order").limit(1).single();
      const upd: Record<string, unknown> = { photo_count: count ?? 0 };
      if (first?.["url"]) upd["cover_photo_url"] = first["url"];
      await (supabase.from("albums") as ReturnType<typeof supabase.from>).update(upd).eq("id", albumId);
    }

    return { success: true, data: { photos: results, errors: errors.length > 0 ? errors : undefined } };
  } catch (e) {
    console.error("[finalizePhotoUploads]", e);
    return { success: false, error: { code: "DATABASE_ERROR", message: "保存失败" } };
  }
}

export async function getPhotoSignedUrl(photoId: string, transform?: { width: number; height: number }): Promise<ActionResult<{ signedUrl: string }>> {
  try {
    const user = await requireAuth();
    const supabase = await createClient();
    const { data: photo } = await (supabase.from("photos") as ReturnType<typeof supabase.from>).select("url, album_id").eq("id", photoId).single() as unknown as { data: { url: string; album_id: string } | null };
    if (!photo) return { success: false, error: { code: "NOT_FOUND", message: "照片不存在" } };

    // Verify album permissions: must exist, not deleted, and published (for students)
    const { data: album } = await (supabase.from("albums") as ReturnType<typeof supabase.from>).select("is_published, deleted_at").eq("id", photo.album_id).single() as unknown as { data: { is_published: boolean; deleted_at: string | null } | null };
    if (!album || album.deleted_at) return { success: false, error: { code: "NOT_FOUND", message: "相册不存在" } };
    if (user.role === "student" && !album.is_published) return { success: false, error: { code: "PERMISSION_DENIED", message: "无权查看" } };

    const tOpts = transform ? { transform: { width: transform.width, height: transform.height, resize: "cover" as const } } : undefined;

    const { data, error } = await supabase.storage.from("photos").createSignedUrl(
      photo.url,
      transform ? 600 : 60,
      tOpts as Record<string, unknown>
    );
    if (error || !data?.signedUrl) return { success: false, error: { code: "STORAGE_ERROR", message: "无法生成链接" } };
    return { success: true, data: { signedUrl: data.signedUrl } };
  } catch (e) {
    console.error("[getPhotoSignedUrl]", e);
    return { success: false, error: { code: "DATABASE_ERROR", message: "操作失败" } };
  }
}

export async function deletePhoto(photoId: string): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const supabase = await createClient();
    const { data: photo } = await (supabase.from("photos") as ReturnType<typeof supabase.from>).select("url, uploaded_by, album_id").eq("id", photoId).single() as unknown as { data: { url: string; uploaded_by: string; album_id: string } | null };
    if (!photo) return { success: false, error: { code: "NOT_FOUND", message: "照片不存在" } };
    if (photo.uploaded_by !== user.id && user.role !== "admin") return { success: false, error: { code: "PERMISSION_DENIED", message: "无权删除" } };

    // Hard delete from DB (photos has no soft-delete per schema)
    const { error } = await (supabase.from("photos") as ReturnType<typeof supabase.from>).delete().eq("id", photoId) as unknown as { error: Error | null };
    if (error) throw error;

    // Best-effort storage cleanup
    await supabase.storage.from("photos").remove([photo.url]).catch(() => {});

    // Update album count
    const { count } = await supabase.from("photos").select("id", { count: "exact", head: true }).eq("album_id", photo.album_id);
    const upd2: Record<string, unknown> = { photo_count: count ?? 0 };
    await (supabase.from("albums") as ReturnType<typeof supabase.from>).update(upd2).eq("id", photo.album_id);
    return { success: true, data: undefined };
  } catch (e) {
    console.error("[deletePhoto]", e);
    return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } };
  }
}
