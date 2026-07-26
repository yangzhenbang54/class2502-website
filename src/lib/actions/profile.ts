"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth";
import { UpdateProfileSchema } from "@/lib/validations/profile";
import type { ActionResult } from "@/types/api";
import type { Database } from "@/types/database";

type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export async function updateOwnProfile(_prev: ActionResult<void> | null, fd: FormData): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const raw = {
      nickname: (fd.get("nickname") as string) || undefined, bio: (fd.get("bio") as string) || undefined,
      phone: (fd.get("phone") as string) || undefined, hometown: (fd.get("hometown") as string) || undefined,
      hobbies: (fd.get("hobbies") as string) || undefined,
    };
    const p = UpdateProfileSchema.safeParse(raw);
    if (!p.success) return { success: false, error: { code: "VALIDATION_ERROR", message: p.error.errors.map((e) => e.message).join("; ") } };

    const upd: ProfileUpdate = {};
    if (p.data.nickname !== undefined) upd.nickname = p.data.nickname || null;
    if (p.data.bio !== undefined) upd.bio = p.data.bio || null;
    if (p.data.phone !== undefined) upd.phone = p.data.phone || null;
    if (p.data.hometown !== undefined) upd.hometown = p.data.hometown || null;
    if (p.data.hobbies !== undefined) upd.hobbies = p.data.hobbies ? [...new Set(p.data.hobbies.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 10) : [];

    const supabase = await createClient();
    const { error } = await supabase.from("profiles").update(upd).eq("student_id", user.id);
    if (error) throw error;
    revalidatePath("/profile");
    return { success: true, data: undefined };
  } catch (e) { console.error("[updateOwnProfile]", e); return { success: false, error: { code: "DATABASE_ERROR", message: "保存失败" } }; }
}
