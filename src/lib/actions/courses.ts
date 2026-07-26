"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireRole } from "@/lib/auth";
import { CreateCourseSchema } from "@/lib/validations/courses";
import type { ActionResult } from "@/types/api";

// --- Helpers (same pattern as notices.ts) ---
type QueryResult<T> = Promise<{ data: T | null; error: Error | null }>;
type MutateResult = Promise<{ error: Error | null }>;

async function selectOne(table: string, id: string, columns = "*") {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).select(columns).eq("id", id).single() as unknown as QueryResult<Record<string, unknown>>;
}

async function insertRow(table: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).insert(data).select().single() as unknown as QueryResult<Record<string, unknown>>;
}

async function updateRow(table: string, id: string, data: Record<string, unknown>) {
  const supabase = await createClient();
  return (supabase.from(table) as ReturnType<typeof supabase.from>).update(data).eq("id", id) as unknown as MutateResult;
}

// ============================================================
// createCourse
// ============================================================

export async function createCourse(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("class_committee", "admin");

    const raw = {
      name: formData.get("name") as string,
      code: (formData.get("code") as string) || undefined,
      semester: formData.get("semester") as string,
      teacher: (formData.get("teacher") as string) || undefined,
      description: (formData.get("description") as string) || undefined,
      classroom: (formData.get("classroom") as string) || undefined,
      credits: formData.get("credits") ? Number(formData.get("credits")) : undefined,
      courseType: (formData.get("courseType") as string) || undefined,
      color: (formData.get("color") as string) || undefined,
      scheduleDayOfWeek: formData.get("scheduleDayOfWeek") ? Number(formData.get("scheduleDayOfWeek")) : undefined,
      scheduleStartPeriod: formData.get("scheduleStartPeriod") ? Number(formData.get("scheduleStartPeriod")) : undefined,
      scheduleEndPeriod: formData.get("scheduleEndPeriod") ? Number(formData.get("scheduleEndPeriod")) : undefined,
    };

    const parsed = CreateCourseSchema.safeParse(raw);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return { success: false, error: { code: "VALIDATION_ERROR", message: msg } };
    }

    const hasSchedule = parsed.data.scheduleDayOfWeek && parsed.data.scheduleStartPeriod && parsed.data.scheduleEndPeriod;

    const { data, error } = await insertRow("courses", {
      name: parsed.data.name,
      code: parsed.data.code || null,
      semester: parsed.data.semester,
      teacher: parsed.data.teacher || null,
      description: parsed.data.description || null,
      classroom: parsed.data.classroom || null,
      credits: parsed.data.credits ?? null,
      course_type: parsed.data.courseType ?? "必修",
      color: parsed.data.color ?? "#3B82F6",
      schedule: hasSchedule
        ? {
            day_of_week: parsed.data.scheduleDayOfWeek,
            start_period: parsed.data.scheduleStartPeriod,
            end_period: parsed.data.scheduleEndPeriod,
            weeks: Array.from({ length: 16 }, (_, i) => i + 1),
          }
        : null,
      created_by: user.id,
    });

    if (error) throw error;

    revalidatePath("/courses");
    return { success: true, data: { id: data?.id as string } };
  } catch (error) {
    if (error instanceof Error && error.message === "PERMISSION_DENIED") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "仅班委和管理员可创建课程" } };
    }
    console.error("[createCourse]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "创建失败，请稍后重试" } };
  }
}

// ============================================================
// updateCourse
// ============================================================

export async function updateCourse(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const id = formData.get("id") as string;

    if (user.role !== "admin" && user.role !== "class_committee") {
      return { success: false, error: { code: "PERMISSION_DENIED", message: "仅班委和管理员可编辑课程" } };
    }

    const { data: existing } = await selectOne("courses", id, "id");
    if (!existing) {
      return { success: false, error: { code: "NOT_FOUND", message: "课程不存在" } };
    }

    const updateData: Record<string, unknown> = {};
    const fields = ["name", "code", "semester", "teacher", "description", "classroom", "courseType", "color"] as const;
    for (const f of fields) {
      const val = formData.get(f);
      if (val !== null && val !== "") updateData[f] = val;
    }

    const credits = formData.get("credits");
    if (credits !== null && credits !== "") updateData["credits"] = Number(credits);

    // Schedule
    const dow = formData.get("scheduleDayOfWeek");
    const sp = formData.get("scheduleStartPeriod");
    const ep = formData.get("scheduleEndPeriod");
    if (dow && sp && ep) {
      const parsed = CreateCourseSchema.pick({ scheduleDayOfWeek: true, scheduleStartPeriod: true, scheduleEndPeriod: true }).safeParse({
        scheduleDayOfWeek: Number(dow),
        scheduleStartPeriod: Number(sp),
        scheduleEndPeriod: Number(ep),
      });
      if (parsed.success) {
        updateData["schedule"] = {
          day_of_week: parsed.data.scheduleDayOfWeek,
          start_period: parsed.data.scheduleStartPeriod,
          end_period: parsed.data.scheduleEndPeriod,
          weeks: Array.from({ length: 16 }, (_, i) => i + 1),
        };
      }
    }

    if (Object.keys(updateData).length === 0) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "至少需要修改一个字段" } };
    }

    const { error } = await updateRow("courses", id, updateData);
    if (error) throw error;

    revalidatePath("/courses");
    revalidatePath(`/courses/${id}`);
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[updateCourse]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败，请稍后重试" } };
  }
}

// ============================================================
// deleteCourse (soft delete)
// ============================================================

export async function deleteCourse(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    await requireRole("class_committee", "admin");
    const id = formData.get("id") as string;

    const { error } = await updateRow("courses", id, { deleted_at: new Date().toISOString() });
    if (error) throw error;

    revalidatePath("/courses");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("[deleteCourse]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "删除失败，请稍后重试" } };
  }
}
