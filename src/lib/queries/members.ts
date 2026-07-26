import { createClient } from "@/lib/supabase/server";
import type { MemberQueryInput } from "@/lib/validations/profile";

export interface MemberListItem {
  id: string; student_id: string; name: string; avatar_url: string | null;
  role: { slug: string; name: string } | null;
  profiles: { nickname: string | null; bio: string | null; hometown: string | null; hobbies: string[] | null } | null;
}

export type MemberDetail = MemberListItem;

function escapeLike(s: string) { return s.replace(/[%_\\]/g, "\\$&"); }

const DIRECTORY_COLUMNS =
  "id, student_id, name, avatar_url, role_slug, role_name, nickname, bio, hometown, hobbies";

function toMember(row: {
  id: string | null;
  student_id: string | null;
  name: string | null;
  avatar_url: string | null;
  role_slug: string | null;
  role_name: string | null;
  nickname: string | null;
  bio: string | null;
  hometown: string | null;
  hobbies: string[] | null;
}): MemberListItem | null {
  if (!row.id || !row.student_id || !row.name || !row.role_slug || !row.role_name) {
    return null;
  }
  return {
    id: row.id,
    student_id: row.student_id,
    name: row.name,
    avatar_url: row.avatar_url,
    role: { slug: row.role_slug, name: row.role_name },
    profiles: {
      nickname: row.nickname,
      bio: row.bio,
      hometown: row.hometown,
      hobbies: row.hobbies,
    },
  };
}

export async function getMembers(params: MemberQueryInput) {
  const supabase = await createClient();
  const { page, pageSize, q, role } = params;
  const from = (page - 1) * pageSize; const to = from + pageSize - 1;

  let query = supabase
    .from("member_directory")
    .select(DIRECTORY_COLUMNS, { count: "exact" })
    .order("student_id", { ascending: true });

  if (q) {
    const safe = escapeLike(q);
    query = /^\d+$/.test(q)
      ? query.ilike("student_id", `%${safe}%`)
      : query.ilike("name", `%${safe}%`);
  }
  if (role) query = query.eq("role_slug", role);

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;
  const items = (data ?? [])
    .map(toMember)
    .filter((item): item is MemberListItem => item !== null);
  return { items, total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getMemberById(id: string): Promise<MemberDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("member_directory")
    .select(DIRECTORY_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toMember(data) : null;
}
