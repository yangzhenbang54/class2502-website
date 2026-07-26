import { createClient } from "@/lib/supabase/server";
import type { ResourceQueryInput } from "@/lib/validations/resources";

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
    .select("id, title, description, category, tags, file_url, file_type, file_size, download_count, created_at, uploader:students!resources_uploaded_by_fkey(name, avatar_url)", { count: "exact" })
    .is("deleted_at", null);

  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (category) query = query.eq("category", category);
  if (tag) query = query.contains("tags", [tag]);
  query = query.order(sort, { ascending: false }).order("created_at", { ascending: false });

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;
  return { items: (data as ResourceListItem[] | null) ?? [], total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getResourceById(id: string): Promise<ResourceDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("resources")
    .select("*, uploader:students!resources_uploaded_by_fkey(name, avatar_url)")
    .eq("id", id).is("deleted_at", null).single();
  return (data as ResourceDetail | null) ?? null;
}

export async function getResourceCategories() { return ["exam", "note", "reference", "exercise", "other"] as const; }
