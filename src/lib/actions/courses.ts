"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateCourseSchema } from "@/lib/validations/courses";
import type { ActionResult } from "@/types/api";
import type { Database } from "@/types/database";

type CourseInsert = Database["public"]["Tables"]["courses"]["Insert"];
type CourseUpdate = Database["public"]["Tables"]["courses"]["Update"];

export async function createCourse(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const raw = {
      name: fd.get("name") as string, code: (fd.get("code") as string) || undefined,
      semester: fd.get("semester") as string, teacher: (fd.get("teacher") as string) || undefined,
      description: (fd.get("description") as string) || undefined, classroom: (fd.get("classroom") as string) || undefined,
      credits: fd.get("credits") ? Number(fd.get("credits")) : undefined,
      courseType: (fd.get("courseType") as string) || undefined, color: (fd.get("color") as string) || undefined,
      scheduleDayOfWeek: fd.get("scheduleDayOfWeek") ? Number(fd.get("scheduleDayOfWeek")) : undefined,
      scheduleStartPeriod: fd.get("scheduleStartPeriod") ? Number(fd.get("scheduleStartPeriod")) : undefined,
      scheduleEndPeriod: fd.get("scheduleEndPeriod") ? Number(fd.get("scheduleEndPeriod")) : undefined,
    };
    const p = CreateCourseSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    const hasSchedule = p.data.scheduleDayOfWeek && p.data.scheduleStartPeriod && p.data.scheduleEndPeriod;
    const supabase = await createClient();
    const insert: CourseInsert = {
      name: p.data.name, code: p.data.code || null, semester: p.data.semester,
      teacher: p.data.teacher || null, description: p.data.description || null,
      classroom: p.data.classroom || null, credits: p.data.credits ?? null,
      course_type: p.data.courseType ?? "必修", color: p.data.color ?? "#3B82F6",
      schedule: hasSchedule ? { day_of_week: p.data.scheduleDayOfWeek, start_period: p.data.scheduleStartPeriod, end_period: p.data.scheduleEndPeriod, weeks: Array.from({ length: 16 }, (_, i) => i + 1) } : null,
      created_by: user.id,
    };
    const { data, error } = await supabase.from("courses").insert(insert).select().single();
    if (error) throw error;
    revalidatePath("/courses");
    return { success: true, data: { id: data.id } };
  } catch (e) { console.error("[createCourse]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败" } }; }
}

export async function updateCourse(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = fd.get("id") as string;
    if (user.role !== "admin" && user.role !== "class_committee") return { success: false, error: { code: "PERMISSION_DENIED", message: "仅班委和管理员可编辑课程" } };

    const supabase = await createClient();
    const { data: existing } = await supabase.from("courses").select("id").eq("id", id).single();
    if (!existing) return { success: false, error: { code: "NOT_FOUND", message: "课程不存在" } };

    const upd: CourseUpdate = {};
    const fields = ["name", "code", "semester", "teacher", "description", "classroom", "course_type", "color"] as const;
    for (const f of fields) { const v = fd.get(f); if (v !== null && v !== "") (upd as Record<string, unknown>)[f] = v; }
    const credits = fd.get("credits"); if (credits !== null && credits !== "") (upd as Record<string, unknown>)["credits"] = Number(credits);

    const dow = fd.get("scheduleDayOfWeek"), sp = fd.get("scheduleStartPeriod"), ep = fd.get("scheduleEndPeriod");
    if (dow && sp && ep) {
      (upd as Record<string, unknown>)["schedule"] = { day_of_week: Number(dow), start_period: Number(sp), end_period: Number(ep), weeks: Array.from({ length: 16 }, (_, i) => i + 1) };
    }
    if (Object.keys(upd as Record<string, unknown>).length === 0) return { success: false, error: { code: "VALIDATION_ERROR", message: "至少需要修改一个字段" } };

    const { error } = await supabase
      .from("courses")
      .update(upd)
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/courses"); revalidatePath(`/courses/${id}`);
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateCourse]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败" } }; }
}

export async function deleteCourse(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    await requireRole("class_committee", "admin");
    const id = fd.get("id") as string;
    const supabase = await createClient();
    const { error } = await supabase
      .from("courses")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/courses");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteCourse]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
