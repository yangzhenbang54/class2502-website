/**
 * Auth utility functions.
 *
 * These are NOT Server Actions — they are internal helpers called by
 * Server Components and Server Actions to get the current user context.
 */
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { CurrentUser } from "@/types/api";

// --- Internal table row types (derived from Database for explicit typing) ---
type StudentRow = Database["public"]["Tables"]["students"]["Row"];
type RoleRow = Database["public"]["Tables"]["roles"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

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
    const s = student as StudentRow | null;
    if (!s || !s.is_active) return null;

    // Step 3: Get role
    const { data: role } = await supabase
      .from("roles")
      .select("slug, name, permission_level")
      .eq("id", s.role_id)
      .single();
    const r = role as Pick<RoleRow, "slug" | "name" | "permission_level"> | null;

    // Step 4: Get profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("student_id", s.id)
      .maybeSingle();
    const p = profile as ProfileRow | null;

    return {
      id: s.id,
      studentId: s.student_id,
      name: s.name,
      email: user.email ?? s.email,
      avatarUrl: s.avatar_url,
      role: (r?.slug as CurrentUser["role"]) ?? "student",
      roleName: r?.name ?? "学生",
      permissionLevel: r?.permission_level ?? 1,
      profile: p ? { ...p, social_links: p.social_links as Record<string, unknown> | null } as CurrentUser["profile"] : null,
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
