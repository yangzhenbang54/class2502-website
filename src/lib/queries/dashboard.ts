/**
 * Dashboard data queries.
 *
 * Server-only. Called from Server Components (app/(dashboard)/page.tsx).
 * Uses Supabase server client — RLS applies automatically.
 */
import { createClient } from "@/lib/supabase/server";

export interface DashboardStats {
  studentCount: number;
  courseCount: number;
  noticeCount: number;
  activityCount: number;
}

export interface NoticeWithAuthor {
  id: string;
  title: string;
  category: string;
  is_pinned: boolean;
  published_at: string | null;
}

export interface ActivitySummary {
  id: string;
  title: string;
  start_time: string;
  location: string | null;
  status: string;
}

export interface CourseSummary {
  id: string;
  name: string;
  teacher: string | null;
  classroom: string | null;
  schedule: Record<string, unknown> | null;
  color: string | null;
}

/**
 * Fetch aggregated statistics for the dashboard stat cards.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();

  const queries = [
    supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("courses").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("notices").select("id", { count: "exact", head: true }).eq("is_published", true).is("deleted_at", null),
    supabase.from("activities").select("id", { count: "exact", head: true }).in("status", ["open", "ongoing"]).is("deleted_at", null),
  ];

  const [students, courses, notices, activities] = await Promise.all(queries);

  return {
    studentCount: students?.count ?? 0,
    courseCount: courses?.count ?? 0,
    noticeCount: notices?.count ?? 0,
    activityCount: activities?.count ?? 0,
  };
}

/**
 * Fetch the 5 most recent published notices.
 */
export async function getRecentNotices(): Promise<NoticeWithAuthor[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notices")
    .select("id, title, category, is_pinned, published_at")
    .eq("is_published", true)
    .is("deleted_at", null)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(5);

  return (data as NoticeWithAuthor[] | null) ?? [];
}

/**
 * Fetch upcoming activities (status = 'open' or 'ongoing'), ordered by start time.
 */
export async function getUpcomingActivities(): Promise<ActivitySummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("activities")
    .select("id, title, start_time, location, status")
    .in("status", ["open", "ongoing"])
    .is("deleted_at", null)
    .order("start_time", { ascending: true })
    .limit(5);

  return (data as ActivitySummary[] | null) ?? [];
}

/**
 * Fetch courses scheduled for today.
 *
 * The schedule JSONB field has shape: { day_of_week: 1-7, start_period, end_period, weeks }.
 * 1 = Monday, 7 = Sunday. Falls back to all active courses
 * if no courses match today's schedule.
 */
export async function getTodayCourses(): Promise<CourseSummary[]> {
  const supabase = await createClient();
  const today = new Date().getDay(); // 0=Sun → map to 7, 1=Mon→1
  const dayOfWeek = today === 0 ? 7 : today;

  // Filter courses where schedule->>'day_of_week' matches today
  const { data } = await supabase
    .from("courses")
    .select("id, name, teacher, classroom, schedule, color")
    .is("deleted_at", null)
    .filter("schedule->>day_of_week", "eq", String(dayOfWeek))
    .order("sort_order", { ascending: true });

  const courses = (data as CourseSummary[] | null) ?? [];
  if (courses.length > 0) return courses;

  // Fallback: if no courses match today's schedule, return all active courses
  const { data: all } = await supabase
    .from("courses")
    .select("id, name, teacher, classroom, schedule, color")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true });

  return (all as CourseSummary[] | null) ?? [];
}
