/**
 * File center data queries. Server-only.
 */
import { createClient } from "@/lib/supabase/server";
import type { FileQueryInput } from "@/lib/validations/files";
import { getDirectoryMemberMap } from "@/lib/queries/member-directory";

export interface FileListItem {
  id: string;
  name: string;
  original_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  category: string;
  folder_path: string | null;
  download_count: number;
  created_at: string;
  uploader: { name: string; avatar_url: string | null } | null;
}

export interface FilesPage {
  items: FileListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function escapeLike(str: string): string {
  return str.replace(/[%_\\]/g, "\\$&");
}

export async function getFiles(params: FileQueryInput): Promise<FilesPage> {
  const supabase = await createClient();
  const { page, pageSize, q, type, folder } = params;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("files")
    .select("id, name, original_name, file_url, file_type, file_size, category, folder_path, download_count, created_at, uploaded_by", { count: "exact" })
    .is("deleted_at", null);

  if (q) {
    const safe = escapeLike(q);
    query = query.ilike("original_name", `%${safe}%`);
  }

  if (type) {
    query = query.eq("file_type", type);
  }

  if (folder) {
    query = query.eq("folder_path", folder);
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw error;
  const rows = data ?? [];
  const directory = await getDirectoryMemberMap(
    rows.map((file) => file.uploaded_by)
  );
  const items: FileListItem[] = rows.map((file) => {
    const uploader = directory.get(file.uploaded_by);
    return {
      id: file.id,
      name: file.name,
      original_name: file.original_name,
      file_url: file.file_url,
      file_type: file.file_type,
      file_size: file.file_size,
      category: file.category,
      folder_path: file.folder_path,
      download_count: file.download_count,
      created_at: file.created_at,
      uploader: uploader
        ? { name: uploader.name, avatar_url: uploader.avatarUrl }
        : null,
    };
  });

  return {
    items,
    total: count ?? 0,
    page,
    pageSize,
    totalPages: Math.ceil((count ?? 0) / pageSize),
  };
}

export async function getFileById(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("files")
    .select("id, name, original_name, file_url, file_type, file_size, category, folder_path, download_count, created_at, uploaded_by")
    .eq("id", id)
    .is("deleted_at", null)
    .single();
  if (!data) return null;
  const directory = await getDirectoryMemberMap([data.uploaded_by]);
  const uploader = directory.get(data.uploaded_by);
  return {
    id: data.id,
    name: data.name,
    original_name: data.original_name,
    file_url: data.file_url,
    file_type: data.file_type,
    file_size: data.file_size,
    category: data.category,
    folder_path: data.folder_path,
    download_count: data.download_count,
    created_at: data.created_at,
    uploader: uploader ? { name: uploader.name, avatar_url: uploader.avatarUrl } : null,
  } satisfies FileListItem;
}

export async function getFileFolders(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("files")
    .select("folder_path")
    .is("deleted_at", null)
    .order("folder_path");

  const folders = new Set<string>();
  for (const row of (data as { folder_path: string | null }[] | null) ?? []) {
    if (row.folder_path && row.folder_path !== "/") {
      folders.add(row.folder_path);
    }
  }
  return Array.from(folders).sort();
}
