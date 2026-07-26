"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateCourseSchema } from "@/lib/validations/courses";
import { hasSlotOverlap } from "@/lib/course-schedule";
import type { ActionResult } from "@/types/api";
import type { Database } from "@/types/database";

type CourseInsert = Database["public"]["Tables"]["courses"]["Insert"];
type CourseUpdate = Database["public"]["Tables"]["courses"]["Update"];

function serializeSlots(formData: FormData): { weekday: number; startPeriod: number; endPeriod: number }[] {
  const slots: { weekday: number; startPeriod: number; endPeriod: number }[] = [];
  let i = 0;
  while (formData.has(`slot_${i}_weekday`)) {
    const w = Number(formData.get(`slot_${i}_weekday`));
    const sp = Number(formData.get(`slot_${i}_startPeriod`));
    const ep = Number(formData.get(`slot_${i}_endPeriod`));
    if (w && sp && ep) slots.push({ weekday: w, startPeriod: sp, endPeriod: ep });
    i++;
  }
  return slots;
}

export async function createCourse(_prev: ActionResult<{ id: string }> | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");
    const slots = serializeSlots(fd);
    const raw = {
      name: fd.get("name") as string, code: (fd.get("code") as string) || undefined,
      semester: fd.get("semester") as string, teacher: (fd.get("teacher") as string) || undefined,
      description: (fd.get("description") as string) || undefined, classroom: (fd.get("classroom") as string) || undefined,
      credits: fd.get("credits") ? Number(fd.get("credits")) : undefined,
      courseType: (fd.get("courseType") as string) || undefined, color: (fd.get("color") as string) || undefined,
      slots,
    };
    const p = CreateCourseSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    if (hasSlotOverlap(p.data.slots)) return { success: false, error: { code: "VALIDATION_ERROR", message: "上课时间不能重叠" } };

    const supabase = await createClient();
    const insert: CourseInsert = {
      name: p.data.name, code: p.data.code || null, semester: p.data.semester,
      teacher: p.data.teacher || null, description: p.data.description || null,
      classroom: p.data.classroom || null, credits: p.data.credits ?? null,
      course_type: p.data.courseType ?? "必修", color: p.data.color ?? "#3B82F6",
      schedule: p.data.slots,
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

    const upd: Record<string, unknown> = {};
    const fields = ["name", "code", "semester", "teacher", "description", "classroom", "course_type", "color"] as const;
    for (const f of fields) { const v = fd.get(f); if (v !== null && v !== "") upd[f] = v; }
    const credits = fd.get("credits"); if (credits !== null && credits !== "") upd["credits"] = Number(credits);

    const slots = serializeSlots(fd);
    if (slots.length > 0) {
      if (hasSlotOverlap(slots)) return { success: false, error: { code: "VALIDATION_ERROR", message: "上课时间不能重叠" } };
      upd["schedule"] = slots;
    }

    if (Object.keys(upd).length === 0) return { success: false, error: { code: "VALIDATION_ERROR", message: "至少需要修改一个字段" } };

    const { error } = await supabase.from("courses").update(upd as CourseUpdate).eq("id", id);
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
    await supabase.from("courses").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    revalidatePath("/courses");
    return { success: true, data: undefined };
  } catch (e) { console.error("[deleteCourse]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败" } }; }
}
