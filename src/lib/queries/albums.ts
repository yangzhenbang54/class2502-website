import { createClient } from "@/lib/supabase/server";
import type { AlbumQueryInput, PhotoQueryInput } from "@/lib/validations/albums";
import { getDirectoryMemberMap } from "@/lib/queries/member-directory";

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
    .select("id, title, description, cover_photo_url, photo_count, is_published, activity_id, created_at, created_by, activity:activities!albums_activity_id_fkey(title)", { count: "exact" })
    .is("deleted_at", null);

  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (activityId) query = query.eq("activity_id", activityId);

  const { data, count, error } = await query.order("created_at", { ascending: false }).range(from, to);
  if (error) throw error;
  const rows = data ?? [];
  const directory = await getDirectoryMemberMap(
    rows.map((album) => album.created_by)
  );
  const items: AlbumListItem[] = rows.map((album) => {
    const creator = directory.get(album.created_by);
    return {
      id: album.id,
      title: album.title,
      description: album.description,
      cover_photo_url: album.cover_photo_url,
      photo_count: album.photo_count,
      is_published: album.is_published,
      activity_id: album.activity_id,
      created_at: album.created_at,
      creator: creator
        ? { name: creator.name, avatar_url: creator.avatarUrl }
        : null,
      activity: album.activity,
    };
  });

  return { items, total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getAlbumById(id: string): Promise<AlbumDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("albums")
    .select("*, activity:activities!albums_activity_id_fkey(title)")
    .eq("id", id).is("deleted_at", null).single();
  if (error || !data) return null;
  const directory = await getDirectoryMemberMap([data.created_by]);
  const creator = directory.get(data.created_by);
  return {
    id: data.id,
    title: data.title,
    description: data.description,
    cover_photo_url: data.cover_photo_url,
    photo_count: data.photo_count,
    is_published: data.is_published,
    activity_id: data.activity_id,
    created_at: data.created_at,
    created_by: data.created_by,
    creator: creator
      ? { name: creator.name, avatar_url: creator.avatarUrl }
      : null,
    activity: data.activity,
  };
}

export async function getAlbumPhotos(albumId: string, params: PhotoQueryInput) {
  const supabase = await createClient();
  const { page, pageSize } = params;
  const from = (page - 1) * pageSize; const to = from + pageSize - 1;

  const { data, count, error } = await supabase.from("photos")
    .select("id, album_id, title, url, thumbnail_url, file_size, width, height, sort_order, taken_at, created_at, uploaded_by", { count: "exact" })
    .eq("album_id", albumId).order("sort_order", { ascending: true }).order("created_at", { ascending: false }).range(from, to);
  if (error) throw error;

  const rows = data ?? [];
  const directory = await getDirectoryMemberMap(
    rows.map((photo) => photo.uploaded_by)
  );
  const items: PhotoItem[] = rows.map((photo) => {
    const uploader = photo.uploaded_by
      ? directory.get(photo.uploaded_by)
      : undefined;
    return {
      id: photo.id,
      album_id: photo.album_id,
      title: photo.title,
      url: photo.url,
      thumbnail_url: photo.thumbnail_url,
      file_size: photo.file_size,
      width: photo.width,
      height: photo.height,
      sort_order: photo.sort_order,
      taken_at: photo.taken_at,
      created_at: photo.created_at,
      uploader: uploader ? { name: uploader.name } : null,
    };
  });
  return { items, total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}
