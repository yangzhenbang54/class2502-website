/**
 * Notice data queries.
 * Server-only. Used by Server Components and Server Actions.
 */
import { createClient } from "@/lib/supabase/server";
import type { NoticeQueryInput } from "@/lib/validations/notices";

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
    .select("id, title, summary, category, is_pinned, is_published, published_at, created_at, updated_at, author:students!notices_author_id_fkey(name, avatar_url)", { count: "exact" })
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

  return {
    items: (data as NoticeListItem[] | null) ?? [],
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
    .select("*, author:students!notices_author_id_fkey(name, avatar_url)")
    .eq("id", id)
    .is("deleted_at", null);

  if (userRole === "student") {
    query = query.eq("is_published", true);
  }

  const { data } = await query.single();
  return (data as NoticeDetail | null) ?? null;
}
