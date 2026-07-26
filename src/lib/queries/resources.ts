import { createClient } from "@/lib/supabase/server";
import type { ResourceQueryInput } from "@/lib/validations/resources";
import { getDirectoryMemberMap } from "@/lib/queries/member-directory";

export interface ResourceListItem {
  id: string; title: string; description: string | null;
  category: string; tags: string[] | null; file_url: string | null;
  file_type: string | null; file_size: number | null;
  download_count: number; created_at: string;
  uploader: { name: string; avatar_url: string | null } | null;
}

export interface ResourceDetail extends ResourceListItem {
  uploaded_by: string;
  external_url?: string | null;
}

function escapeLike(s: string) { return s.replace(/[%_\\]/g, "\\$&"); }

export async function getResources(params: ResourceQueryInput) {
  const supabase = await createClient();
  const { page, pageSize, q, category, tag, sort } = params;
  const from = (page - 1) * pageSize; const to = from + pageSize - 1;

  let query = supabase.from("resources")
    .select("id, title, description, category, tags, file_url, file_type, file_size, download_count, created_at, uploaded_by", { count: "exact" })
    .is("deleted_at", null);

  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (category) query = query.eq("category", category);
  if (tag) query = query.contains("tags", [tag]);
  query = query.order(sort, { ascending: false }).order("created_at", { ascending: false });

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;
  const rows = data ?? [];
  const directory = await getDirectoryMemberMap(
    rows.map((resource) => resource.uploaded_by)
  );
  const items: ResourceListItem[] = rows.map((resource) => {
    const uploader = directory.get(resource.uploaded_by);
    return {
      id: resource.id,
      title: resource.title,
      description: resource.description,
      category: resource.category,
      tags: resource.tags,
      file_url: resource.file_url,
      file_type: resource.file_type,
      file_size: resource.file_size,
      download_count: resource.download_count,
      created_at: resource.created_at,
      uploader: uploader
        ? { name: uploader.name, avatar_url: uploader.avatarUrl }
        : null,
    };
  });
  return { items, total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getResourceById(id: string): Promise<ResourceDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("resources")
    .select("*")
    .eq("id", id).is("deleted_at", null).single();
  if (error || !data) return null;
  const directory = await getDirectoryMemberMap([data.uploaded_by]);
  const uploader = directory.get(data.uploaded_by);
  return {
    id: data.id,
    title: data.title,
    description: data.description,
    category: data.category,
    tags: data.tags,
    file_url: data.file_url,
    file_type: data.file_type,
    file_size: data.file_size,
    download_count: data.download_count,
    created_at: data.created_at,
    uploaded_by: data.uploaded_by,
    uploader: uploader
      ? { name: uploader.name, avatar_url: uploader.avatarUrl }
      : null,
  };
}

export async function getResourceCategories() { return ["exam", "note", "reference", "exercise", "other"] as const; }

export interface ResourceFileOption {
  id: string;
  name: string;
  fileType: string;
  fileSize: number;
}

export async function getResourceFileOptions(): Promise<ResourceFileOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("files")
    .select("id, original_name, file_type, file_size")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((file) => ({
    id: file.id,
    name: file.original_name,
    fileType: file.file_type,
    fileSize: file.file_size,
  }));
}
