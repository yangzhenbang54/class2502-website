import { createClient } from "@/lib/supabase/server";

export interface AdminStats {
  totalStudents: number; activeStudents: number; inactiveStudents: number;
  committeeCount: number; adminCount: number;
  courseCount: number; noticeCount: number; activityCount: number; fileCount: number;
  trashCount: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = await createClient();
  const tables = [
    supabase.from("students").select("id", { count: "exact", head: true }),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", false),
    supabase.from("students").select("id, roles!inner(slug)", { count: "exact", head: true }).eq("roles.slug", "class_committee"),
    supabase.from("students").select("id, roles!inner(slug)", { count: "exact", head: true }).eq("roles.slug", "admin"),
    supabase.from("courses").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("notices").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("activities").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("files").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.rpc("count_trash" as never),
  ];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const results = await Promise.all(tables as any);
  return {
    totalStudents: (results[0] as { count: number }).count ?? 0,
    activeStudents: (results[1] as { count: number }).count ?? 0,
    inactiveStudents: (results[2] as { count: number }).count ?? 0,
    committeeCount: (results[3] as { count: number }).count ?? 0,
    adminCount: (results[4] as { count: number }).count ?? 0,
    courseCount: (results[5] as { count: number }).count ?? 0,
    noticeCount: (results[6] as { count: number }).count ?? 0,
    activityCount: (results[7] as { count: number }).count ?? 0,
    fileCount: (results[8] as { count: number }).count ?? 0,
    trashCount: 0,
  };
}
