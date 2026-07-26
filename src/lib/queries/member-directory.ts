import { createClient } from "@/lib/supabase/server";

export interface DirectoryMember {
  id: string;
  studentId: string;
  name: string;
  avatarUrl: string | null;
  roleSlug: string;
  roleName: string;
  nickname: string | null;
  bio: string | null;
  hometown: string | null;
  hobbies: string[] | null;
}

export async function getDirectoryMemberMap(
  ids: Array<string | null | undefined>
): Promise<Map<string, DirectoryMember>> {
  const uniqueIds = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (uniqueIds.length === 0) return new Map();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("member_directory")
    .select(
      "id, student_id, name, avatar_url, role_slug, role_name, nickname, bio, hometown, hobbies"
    )
    .in("id", uniqueIds);

  if (error) throw error;

  const result = new Map<string, DirectoryMember>();
  for (const row of data ?? []) {
    if (!row.id || !row.student_id || !row.name || !row.role_slug || !row.role_name) {
      continue;
    }
    result.set(row.id, {
      id: row.id,
      studentId: row.student_id,
      name: row.name,
      avatarUrl: row.avatar_url,
      roleSlug: row.role_slug,
      roleName: row.role_name,
      nickname: row.nickname,
      bio: row.bio,
      hometown: row.hometown,
      hobbies: row.hobbies,
    });
  }
  return result;
}
