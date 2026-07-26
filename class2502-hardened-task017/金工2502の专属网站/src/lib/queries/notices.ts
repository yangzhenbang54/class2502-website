/**
 * Notice data queries.
 * Server-only. Used by Server Components and Server Actions.
 */
import { createClient } from "@/lib/supabase/server";
import type { NoticeQueryInput } from "@/lib/validations/notices";
import { getDirectoryMemberMap } from "@/lib/queries/member-directory";

/** Escape PostgREST ILIKE special characters: % _ \ */
function escapeLike(str: string): string {
  return str.replace(/[%_\\]/g, "\\$&");
}

export interface NoticeListItem {
  id: string;
  title: string;
  summary: string | null;
  category: string;
  is_pinned: boolean;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author: { name: string; avatar_url: string | null } | null;
}

export interface NoticeDetail {
  id: string;
  title: string;
  content: string;
  summary: string | null;
  category: string;
  is_pinned: boolean;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author_id: string;
  author: { name: string; avatar_url: string | null } | null;
}

export interface NoticesPage {
  items: NoticeListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Fetch a paginated, filtered, searchable list of notices.
 * Students see only published + not deleted.
 * Committee/admin see all (RLS also enforces this at DB level).
 */
export async function getNotices(
  params: NoticeQueryInput,
  userRole?: string
): Promise<NoticesPage> {
  const supabase = await createClient();
  const { page, pageSize, category, q } = params;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("notices")
    .select("id, title, summary, category, is_pinned, is_published, published_at, created_at, updated_at, author_id", { count: "exact" })
    .is("deleted_at", null);

  // Students only see published notices
  if (userRole === "student") {
    query = query.eq("is_published", true);
  }

  if (category) {
    query = query.eq("category", category);
  }

  if (q) {
    const safe = escapeLike(q);
    // Use separate ilike filters instead of .or() to avoid PostgREST expression injection
    query = query.ilike("title", `%${safe}%`);
    // Note: searching content requires a second query or DB function for combined search.
    // For MVP, title-only search is sufficient and safe.
  }

  const { data, count, error } = await query
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .range(from, to);

  if (error) throw error;
  const rows = data ?? [];
  const authors = await getDirectoryMemberMap(rows.map((row) => row.author_id));
  const items: NoticeListItem[] = rows.map((row) => {
    const author = authors.get(row.author_id);
    return {
      id: row.id,
      title: row.title,
      summary: row.summary,
      category: row.category,
      is_pinned: row.is_pinned,
      is_published: row.is_published,
      published_at: row.published_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
      author: author
        ? { name: author.name, avatar_url: author.avatarUrl }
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

/**
 * Fetch a single notice by ID.
 * Returns null if not found, deleted, or not accessible by the user.
 */
export async function getNoticeById(
  id: string,
  userRole?: string
): Promise<NoticeDetail | null> {
  const supabase = await createClient();

  let query = supabase
    .from("notices")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null);

  if (userRole === "student") {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const authors = await getDirectoryMemberMap([data.author_id]);
  const author = authors.get(data.author_id);
  return {
    id: data.id,
    title: data.title,
    content: data.content,
    summary: data.summary,
    category: data.category,
    is_pinned: data.is_pinned,
    is_published: data.is_published,
    published_at: data.published_at,
    created_at: data.created_at,
    updated_at: data.updated_at,
    author_id: data.author_id,
    author: author ? { name: author.name, avatar_url: author.avatarUrl } : null,
  };
}
