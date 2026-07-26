import { createClient } from "@/lib/supabase/server";
import type { AlbumQueryInput, PhotoQueryInput } from "@/lib/validations/albums";

export interface AlbumListItem {
  id: string; title: string; description: string | null;
  cover_photo_url: string | null; photo_count: number;
  is_published: boolean; activity_id: string | null;
  created_at: string;
  creator: { name: string; avatar_url: string | null } | null;
  activity: { title: string } | null;
}

export interface AlbumDetail extends AlbumListItem {
  created_by: string;
}

export interface PhotoItem {
  id: string; album_id: string; title: string | null;
  url: string; thumbnail_url: string | null;
  file_size: number | null; width: number | null; height: number | null;
  sort_order: number; taken_at: string | null; created_at: string;
  uploader: { name: string } | null;
}

function escapeLike(s: string) { return s.replace(/[%_\\]/g, "\\$&"); }

export async function getAlbums(params: AlbumQueryInput) {
  const supabase = await createClient();
  const { page, pageSize, q, activityId } = params;
  const from = (page - 1) * pageSize; const to = from + pageSize - 1;

  let query = supabase.from("albums")
    .select("id, title, description, cover_photo_url, photo_count, is_published, activity_id, created_at, creator:students!albums_created_by_fkey(name, avatar_url), activity:activities!albums_activity_id_fkey(title)", { count: "exact" })
    .is("deleted_at", null).eq("is_published", true);

  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (activityId) query = query.eq("activity_id", activityId);

  const { data, count, error } = await query.order("created_at", { ascending: false }).range(from, to);
  if (error) throw error;

  return { items: (data as AlbumListItem[] | null) ?? [], total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getAlbumById(id: string): Promise<AlbumDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("albums")
    .select("*, creator:students!albums_created_by_fkey(name, avatar_url), activity:activities!albums_activity_id_fkey(title)")
    .eq("id", id).is("deleted_at", null).single();
  return (data as AlbumDetail | null) ?? null;
}

export async function getAlbumPhotos(albumId: string, params: PhotoQueryInput) {
  const supabase = await createClient();
  const { page, pageSize } = params;
  const from = (page - 1) * pageSize; const to = from + pageSize - 1;

  const { data, count, error } = await supabase.from("photos")
    .select("id, album_id, title, url, thumbnail_url, file_size, width, height, sort_order, taken_at, created_at, uploader:students!photos_uploaded_by_fkey(name)", { count: "exact" })
    .eq("album_id", albumId).order("sort_order", { ascending: true }).order("created_at", { ascending: false }).range(from, to);
  if (error) throw error;

  return { items: (data as PhotoItem[] | null) ?? [], total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}
