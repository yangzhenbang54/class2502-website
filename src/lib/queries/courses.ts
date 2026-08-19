/**
 * Course data queries. Server-only.
 */
import { createClient } from "@/lib/supabase/server";
import type { CourseQueryInput } from "@/lib/validations/courses";
import { getDirectoryMemberMap } from "@/lib/queries/member-directory";
import { parseCourseSlots } from "@/lib/course-schedule";

export interface CourseListItem {
  id: string;
  name: string;
  code: string | null;
  semester: string;
  teacher: string | null;
  description: string | null;
  classroom: string | null;
  credits: number | null;
  course_type: string | null;
  color: string | null;
  schedule: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface CourseDetail extends CourseListItem {
  created_by: string | null;
  creator: { name: string } | null;
  files: CourseFileInfo[];
}

export interface CourseFileInfo {
  id: string;
  name: string;
  file_url: string;
  file_type: string;
  file_size: number | null;
  created_at: string;
  uploader: { name: string } | null;
}

/** Escape PostgREST ILIKE special characters */
function escapeLike(str: string): string {
  return str.replace(/[%_\\]/g, "\\$&");
}

/**
 * Fetch filtered course list. Supports name search + weekday filter.
 */
export async function getCourses(params: CourseQueryInput): Promise<CourseListItem[]> {
  const supabase = await createClient();
  const { q, day } = params;

  let query = supabase
    .from("courses")
    .select("id, name, code, semester, teacher, description, classroom, credits, course_type, color, schedule, created_at, updated_at")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (q) {
    const safe = escapeLike(q);
    query = query.or(`name.ilike.%${safe}%,teacher.ilike.%${safe}%`);
  }

  const { data } = await query;
  const courses = (data as CourseListItem[] | null) ?? [];

  return day
    ? courses.filter((course) => parseCourseSlots(course.schedule).some((slot) => slot.weekday === day))
    : courses;
}

/**
 * Fetch a single course with its files.
 */
export async function getCourseById(id: string): Promise<CourseDetail | null> {
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  if (!course) return null;

  const { data: files } = await supabase
    .from("course_files")
    .select("id, name, file_url, file_type, file_size, created_at, uploaded_by")
    .eq("course_id", id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const directory = await getDirectoryMemberMap([
    course.created_by,
    ...(files ?? []).map((file) => file.uploaded_by),
  ]);
  const creator = course.created_by
    ? directory.get(course.created_by)
    : undefined;

  return {
    id: course.id,
    name: course.name,
    code: course.code,
    semester: course.semester,
    teacher: course.teacher,
    description: course.description,
    classroom: course.classroom,
    credits: course.credits,
    course_type: course.course_type,
    color: course.color,
    schedule: course.schedule as Record<string, unknown> | null,
    created_at: course.created_at,
    updated_at: course.updated_at,
    created_by: course.created_by,
    creator: creator ? { name: creator.name } : null,
    files: (files ?? []).map((file) => {
      const uploader = file.uploaded_by
        ? directory.get(file.uploaded_by)
        : undefined;
      return {
        id: file.id,
        name: file.name,
        file_url: file.file_url,
        file_type: file.file_type,
        file_size: file.file_size,
        created_at: file.created_at,
        uploader: uploader ? { name: uploader.name } : null,
      };
    }),
  };
}
