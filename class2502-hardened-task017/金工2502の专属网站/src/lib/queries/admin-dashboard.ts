import { createClient } from "@/lib/supabase/server";

export interface AdminStats {
  totalStudents: number; activeStudents: number; inactiveStudents: number;
  committeeCount: number; adminCount: number;
  courseCount: number; noticeCount: number; activityCount: number; fileCount: number;
  trashCount: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = await createClient();
  const [
    totalStudents,
    activeStudents,
    inactiveStudents,
    committeeCount,
    adminCount,
    courseCount,
    noticeCount,
    activityCount,
    fileCount,
    trashCourses,
    trashNotices,
    trashResources,
    trashActivities,
    trashAlbums,
    trashFiles,
  ] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", false),
    supabase.from("students").select("id, roles!inner(slug)", { count: "exact", head: true }).eq("roles.slug", "class_committee"),
    supabase.from("students").select("id, roles!inner(slug)", { count: "exact", head: true }).eq("roles.slug", "admin"),
    supabase.from("courses").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("notices").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("activities").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("files").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("courses").select("id", { count: "exact", head: true }).not("deleted_at", "is", null),
    supabase.from("notices").select("id", { count: "exact", head: true }).not("deleted_at", "is", null),
    supabase.from("resources").select("id", { count: "exact", head: true }).not("deleted_at", "is", null),
    supabase.from("activities").select("id", { count: "exact", head: true }).not("deleted_at", "is", null),
    supabase.from("albums").select("id", { count: "exact", head: true }).not("deleted_at", "is", null),
    supabase.from("files").select("id", { count: "exact", head: true }).not("deleted_at", "is", null),
  ]);
  const results = [
    totalStudents,
    activeStudents,
    inactiveStudents,
    committeeCount,
    adminCount,
    courseCount,
    noticeCount,
    activityCount,
    fileCount,
    trashCourses,
    trashNotices,
    trashResources,
    trashActivities,
    trashAlbums,
    trashFiles,
  ];
  const failed = results.find((result) => result.error);
  if (failed?.error) throw failed.error;

  return {
    totalStudents: totalStudents.count ?? 0,
    activeStudents: activeStudents.count ?? 0,
    inactiveStudents: inactiveStudents.count ?? 0,
    committeeCount: committeeCount.count ?? 0,
    adminCount: adminCount.count ?? 0,
    courseCount: courseCount.count ?? 0,
    noticeCount: noticeCount.count ?? 0,
    activityCount: activityCount.count ?? 0,
    fileCount: fileCount.count ?? 0,
    trashCount:
      (trashCourses.count ?? 0) +
      (trashNotices.count ?? 0) +
      (trashResources.count ?? 0) +
      (trashActivities.count ?? 0) +
      (trashAlbums.count ?? 0) +
      (trashFiles.count ?? 0),
  };
}
