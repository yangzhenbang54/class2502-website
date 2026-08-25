"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoginSchema, ChangePasswordSchema } from "@/lib/validations/auth";
import { AUTH_DOMAIN } from "@/lib/constants";
import type { ActionResult } from "@/types/api";

// ============================================================
// login()
// ============================================================

interface LoginSuccessData {
  requiresPasswordChange?: boolean;
}

export async function login(
  _prevState: ActionResult<LoginSuccessData> | null,
  formData: FormData
): Promise<ActionResult<LoginSuccessData>> {
  const studentId = formData.get("studentId") as string;
  const password = formData.get("password") as string;

  const parsed = LoginSchema.safeParse({ studentId, password });
  if (!parsed.success) {
    const message = parsed.error.errors.map((e) => e.message).join("; ");
    return { success: false, error: { code: "VALIDATION_ERROR", message } };
  }

  try {
    const supabase = await createClient();
    const email = `${studentId}${AUTH_DOMAIN}`;

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user) {
      return { success: false, error: { code: "AUTH_INVALID_CREDENTIALS", message: "学号或密码错误，请重试" } };
    }

    const { data: student } = await supabase
      .from("students")
      .select("password_changed_at, is_active")
      .eq("id", authData.user.id)
      .single();

    if (!student) {
      return { success: false, error: { code: "AUTH_USER_NOT_FOUND", message: "该学号未注册，请联系管理员" } };
    }
    if (!student.is_active) {
      await supabase.auth.signOut();
      return { success: false, error: { code: "AUTH_USER_INACTIVE", message: "账号已被禁用，请联系管理员" } };
    }

    await supabase
      .from("students")
      .update({ last_sign_in_at: new Date().toISOString() })
      .eq("id", authData.user.id);

    if (!student.password_changed_at) {
      return { success: true, data: { requiresPasswordChange: true } };
    }

    return { success: true, data: {} };
  } catch (error) {
    console.error("[login]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "登录失败，请稍后重试" } };
  }
}

// ============================================================
// logout()
// ============================================================

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// ============================================================
// updatePassword() — first login password change
// ============================================================

export async function updatePassword(
  _prevState: ActionResult<{ message: string }> | null,
  formData: FormData
): Promise<ActionResult<{ message: string }>> {
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  const parsed = ChangePasswordSchema.safeParse({ newPassword, confirmPassword });
  if (!parsed.success) {
    const message = parsed.error.errors.map((e) => e.message).join("; ");
    return { success: false, error: { code: "VALIDATION_ERROR", message } };
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: { code: "AUTH_REQUIRED", message: "请先登录" } };

    const { error: updateError } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
    if (updateError) {
      if (updateError.message.toLowerCase().includes("same")) {
        return { success: false, error: { code: "AUTH_SAME_PASSWORD", message: "新密码不能与旧密码相同" } };
      }
      throw updateError;
    }

    await supabase
      .from("students")
      .update({ password_changed_at: new Date().toISOString() })
      .eq("id", user.id);

    revalidatePath("/", "layout");
    return { success: true, data: { message: "密码修改成功" } };
  } catch (error) {
    console.error("[updatePassword]", error);
    return { success: false, error: { code: "DATABASE_ERROR", message: "修改失败，请稍后重试" } };
  }
}
