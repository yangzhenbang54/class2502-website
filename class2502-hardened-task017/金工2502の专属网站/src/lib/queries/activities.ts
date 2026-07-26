import { createClient } from "@/lib/supabase/server";
import type { ActivityQueryInput } from "@/lib/validations/activities";
import { getDirectoryMemberMap } from "@/lib/queries/member-directory";

export interface ActivityListItem {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  start_time: string;
  end_time: string | null;
  max_participants: number | null;
  status: string;
  cover_image_url: string | null;
  created_at: string;
  organizer: { name: string; avatar_url: string | null } | null;
  member_count: number;
}

export interface ActivityDetail extends ActivityListItem {
  organizer_id: string;
  members: ActivityMemberInfo[];
}

export interface ActivityMemberInfo {
  id: string;
  student_id: string;
  status: string;
  registered_at: string;
  student: { name: string; student_id: string; avatar_url: string | null } | null;
}

function escapeLike(s: string) { return s.replace(/[%_\\]/g, "\\$&"); }

export async function getActivities(params: ActivityQueryInput): Promise<{ items: ActivityListItem[]; total: number; page: number; totalPages: number }> {
  const supabase = await createClient();
  const { page, pageSize, q, status } = params;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("activities")
    .select("id, title, description, location, start_time, end_time, max_participants, status, cover_image_url, created_at, organizer_id", { count: "exact" })
    .is("deleted_at", null);

  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);

  const { data, count, error } = await query
    .order("start_time", { ascending: true })
    .range(from, to);
  if (error) throw error;

  const rows = data ?? [];
  const organizers = await getDirectoryMemberMap(
    rows.map((activity) => activity.organizer_id)
  );
  const items: ActivityListItem[] = rows.map((activity) => {
    const organizer = organizers.get(activity.organizer_id);
    return {
      id: activity.id,
      title: activity.title,
      description: activity.description,
      location: activity.location,
      start_time: activity.start_time,
      end_time: activity.end_time,
      max_participants: activity.max_participants,
      status: activity.status,
      cover_image_url: activity.cover_image_url,
      created_at: activity.created_at,
      organizer: organizer
        ? { name: organizer.name, avatar_url: organizer.avatarUrl }
        : null,
      member_count: 0,
    };
  });

  // Batch fetch member counts
  if (items.length > 0) {
    const ids = items.map((a) => a.id);
    const { data: counts } = await supabase
      .from("activity_members")
      .select("activity_id")
      .in("activity_id", ids)
      .in("status", ["registered", "attended"]);
    const countMap = new Map<string, number>();
    for (const row of (counts as { activity_id: string }[] | null) ?? []) {
      countMap.set(row.activity_id, (countMap.get(row.activity_id) ?? 0) + 1);
    }
    for (const item of items) item.member_count = countMap.get(item.id) ?? 0;
  }

  return { items, total: count ?? 0, page, totalPages: Math.ceil((count ?? 0) / pageSize) };
}

export async function getActivityById(id: string): Promise<ActivityDetail | null> {
  const supabase = await createClient();
  const { data: activity } = await supabase
    .from("activities")
    .select("*")
    .eq("id", id).is("deleted_at", null).single();
  if (!activity) return null;

  const { data: members } = await supabase
    .from("activity_members")
    .select("id, student_id, status, registered_at")
    .eq("activity_id", id).order("registered_at", { ascending: true });

  const directory = await getDirectoryMemberMap([
    activity.organizer_id,
    ...(members ?? []).map((member) => member.student_id),
  ]);
  const organizer = directory.get(activity.organizer_id);
  const memberRows: ActivityMemberInfo[] = (members ?? []).map((member) => {
    const student = directory.get(member.student_id);
    return {
      id: member.id,
      student_id: member.student_id,
      status: member.status,
      registered_at: member.registered_at,
      student: student
        ? {
            name: student.name,
            student_id: student.studentId,
            avatar_url: student.avatarUrl,
          }
        : null,
    };
  });

  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    location: activity.location,
    start_time: activity.start_time,
    end_time: activity.end_time,
    max_participants: activity.max_participants,
    status: activity.status,
    cover_image_url: activity.cover_image_url,
    created_at: activity.created_at,
    organizer: organizer
      ? { name: organizer.name, avatar_url: organizer.avatarUrl }
      : null,
    member_count: memberRows.filter((member) =>
      ["registered", "attended"].includes(member.status)
    ).length,
    organizer_id: activity.organizer_id,
    members: memberRows,
  };
}

export async function getCurrentMembership(activityId: string): Promise<{ id: string; status: string } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("activity_members")
    .select("id, status")
    .eq("activity_id", activityId)
    .eq("student_id", user.id)
    .maybeSingle();

  return (data as { id: string; status: string } | null) ?? null;
}
