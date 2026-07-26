import { createClient } from "@/lib/supabase/server";
import type { ResourceQueryInput } from "@/lib/validations/resources";
import { getDirectoryMemberMap } from "@/lib/queries/member-directory";

export interface ResourceListItem {
  id: string; title: string; description: string | null;
  category: string; tags: string[] | null; file_url: string | null;
  file_type: string | null; file_size: number | null;
  download_count: number; created_at: string;
  uploader: { name: string; avatarUrl: string | null } | null;
  fileCount: number;
}

export interface ResourceDetail extends ResourceListItem {
  uploaded_by: string;
  files: AttachedFile[];
}

export interface AttachedFile {
  id: string;
  name: string;
  original_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  created_at: string;
  uploader: { name: string } | null;
}

export interface ResourceFileOption {
  id: string;
  original_name: string;
  file_type: string;
  file_size: number;
  created_at: string;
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
  query = query.order(sort ?? "created_at", { ascending: false }).order("created_at", { ascending: false });

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;

  const rows = (data ?? []) as unknown as (ResourceListItem & { uploaded_by: string })[];
  const directory = await getDirectoryMemberMap(rows.map((r) => r.uploaded_by).filter(Boolean));
  const resourceIds = rows.map((r) => r.id);

  // Batch fetch file counts
  const { data: counts } = await supabase.from("resource_files").select("resource_id").in("resource_id", resourceIds);
  const countMap = new Map<string, number>();
  for (const row of (counts ?? [])) countMap.set(row.resource_id, (countMap.get(row.resource_id) ?? 0) + 1);

  const items: ResourceListItem[] = rows.map((r) => ({
    ...r,
    uploader: directory.get(r.uploaded_by) ?? null,
    fileCount: countMap.get(r.id) ?? 0,
  }));

  return { items, total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getResourceById(id: string): Promise<ResourceDetail | null> {
  const supabase = await createClient();
  const { data: resource } = await supabase.from("resources")
    .select("*").eq("id", id).is("deleted_at", null).single();
  if (!resource) return null;

  // Get attached files
  const { data: links } = await supabase.from("resource_files")
    .select("file_id").eq("resource_id", id).order("sort_order");
  const fileIds = (links ?? []).map((l) => l.file_id);

  let files: AttachedFile[] = [];
  if (fileIds.length > 0) {
    const { data: fileData } = await supabase.from("files")
      .select("id, name, original_name, file_url, file_type, file_size, created_at, uploaded_by")
      .in("id", fileIds).is("deleted_at", null);
    const dir = await getDirectoryMemberMap((fileData ?? []).map((f) => f.uploaded_by).filter(Boolean));
    files = (fileData ?? []).map((f) => ({
      id: f.id, name: f.name, original_name: f.original_name, file_url: f.file_url,
      file_type: f.file_type, file_size: f.file_size, created_at: f.created_at,
      uploader: dir.get(f.uploaded_by) ?? null,
    }));
  }

  const dir = await getDirectoryMemberMap([resource.uploaded_by]);
  return {
    id: resource.id, title: resource.title, description: resource.description,
    category: resource.category, tags: resource.tags,
    file_url: resource.file_url, file_type: resource.file_type, file_size: resource.file_size,
    download_count: resource.download_count, created_at: resource.created_at,
    uploader: dir.get(resource.uploaded_by) ?? null,
    uploaded_by: resource.uploaded_by, files,
    fileCount: files.length,
  };
}

/** Get available files for resource attachment */
export async function getResourceFileOptions(): Promise<ResourceFileOption[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("files")
    .select("id, original_name, file_type, file_size, created_at")
    .is("deleted_at", null).order("created_at", { ascending: false }).limit(200);
  return (data ?? []) as ResourceFileOption[];
}
