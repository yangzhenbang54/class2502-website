/**
 * Auth utility functions.
 *
 * These are NOT Server Actions — they are internal helpers called by
 * Server Components and Server Actions to get the current user context.
 */
import { createClient } from "@/lib/supabase/server";
import type { CurrentUser } from "@/types/api";

/**
 * Get the current authenticated user with role and profile.
 *
 * Returns null if no valid session exists or the user is not in the students table.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const supabase = await createClient();

    // Step 1: Get Supabase Auth user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) return null;

    // Step 2: Get student record
    const { data: student } = await supabase
      .from("students")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!student) return null;

    // Step 3: Get role
    const { data: role } = await supabase
      .from("roles")
      .select("slug, name, permission_level")
      .eq("id", student["role_id"])
      .single();

    // Step 4: Get profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("student_id", student["id"])
      .maybeSingle();

    const roleData = role as Record<string, unknown> | null;
    const roleSlug = (roleData?.["slug"] as string) || "student";
    const roleName = (roleData?.["name"] as string) || "学生";
    const permissionLevel = (roleData?.["permission_level"] as number) || 1;
    const studentData = student as Record<string, unknown>;

    return {
      id: studentData["id"] as string,
      studentId: studentData["student_id"] as string,
      name: studentData["name"] as string,
      email: (studentData["email"] as string) || "",
      avatarUrl: studentData["avatar_url"] as string | null,
      role: roleSlug as CurrentUser["role"],
      roleName,
      permissionLevel,
      profile: profile as CurrentUser["profile"] | null,
    };
  } catch {
    return null;
  }
}

/**
 * Require authentication. Throws if no valid session.
 */
export async function requireAuth(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("AUTH_REQUIRED");
  }
  return user;
}

/**
 * Require a specific role (or roles). Throws if user lacks permission.
 */
export async function requireRole(...roles: string[]): Promise<CurrentUser> {
  const user = await requireAuth();
  if (!roles.includes(user.role)) {
    throw new Error("PERMISSION_DENIED");
  }
  return user;
}

/**
 * Get the current user's profile (extended info).
 */
export async function getCurrentProfile() {
  const user = await getCurrentUser();
  if (!user) return null;
  return user.profile;
}
