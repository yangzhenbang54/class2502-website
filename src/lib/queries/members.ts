import { createClient } from "@/lib/supabase/server";
import type { MemberQueryInput } from "@/lib/validations/profile";

export interface MemberListItem {
  id: string; student_id: string; name: string; avatar_url: string | null;
  role: { slug: string; name: string } | null;
  profiles: { nickname: string | null; bio: string | null; hometown: string | null; hobbies: string[] | null } | null;
}

export type MemberDetail = MemberListItem;

function escapeLike(s: string) { return s.replace(/[%_\\]/g, "\\$&"); }

/** Public fields whitelist — never select * from students */
const STUDENT_COLS = "id, student_id, name, avatar_url, role:roles(slug, name)";
const PROFILE_COLS = "profiles(nickname, bio, hometown, hobbies)";

export async function getMembers(params: MemberQueryInput) {
  const supabase = await createClient();
  const { page, pageSize, q, role } = params;
  const from = (page - 1) * pageSize; const to = from + pageSize - 1;

  let query = supabase.from("students")
    .select(`${STUDENT_COLS}, ${PROFILE_COLS}`, { count: "exact" })
    .eq("is_active", true).order("student_id", { ascending: true });

  if (q) query = query.or(`name.ilike.%${escapeLike(q)}%,student_id.ilike.%${escapeLike(q)}%`);
  if (role) query = query.eq("roles.slug", role);

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;
  return { items: (data as MemberListItem[] | null) ?? [], total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getMemberById(id: string): Promise<MemberDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("students")
    .select(`${STUDENT_COLS}, ${PROFILE_COLS}`)
    .eq("id", id).eq("is_active", true).single();
  return (data as MemberDetail | null) ?? null;
}
