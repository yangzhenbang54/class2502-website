"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth";
import { UpdateProfileSchema } from "@/lib/validations/profile";
import type { ActionResult } from "@/types/api";

export async function updateOwnProfile(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const raw = {
      nickname: (fd.get("nickname") as string) || undefined,
      bio: (fd.get("bio") as string) || undefined,
      phone: (fd.get("phone") as string) || undefined,
      hometown: (fd.get("hometown") as string) || undefined,
      hobbies: (fd.get("hobbies") as string) || undefined,
    };

    const p = UpdateProfileSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    const updateData: Record<string, unknown> = {};
    if (p.data.nickname !== undefined) updateData["nickname"] = p.data.nickname || null;
    if (p.data.bio !== undefined) updateData["bio"] = p.data.bio || null;
    if (p.data.phone !== undefined) updateData["phone"] = p.data.phone || null;
    if (p.data.hometown !== undefined) updateData["hometown"] = p.data.hometown || null;
    if (p.data.hobbies !== undefined) {
      updateData["hobbies"] = p.data.hobbies ? [...new Set(p.data.hobbies.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 10) : [];
    }

    const supabase = await createClient();
    const { error } = await (supabase.from("profiles") as ReturnType<typeof supabase.from>)
      .update(updateData).eq("student_id", user.id) as unknown as { error: Error | null };

    if (error) throw error;
    revalidatePath("/profile");
    return { success: true, data: undefined };
  } catch (e) {
    console.error("[updateOwnProfile]", e);
    return { success: false, error: { code: "DATABASE_ERROR", message: "保存失败" } };
  }
}
