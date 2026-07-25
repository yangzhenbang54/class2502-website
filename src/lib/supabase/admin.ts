/**
 * ⚠️  ADMIN SUPABASE CLIENT — SERVER ONLY  ⚠️
 *
 * This client uses the SUPABASE_SERVICE_ROLE_KEY which BYPASSES Row Level Security.
 *
 * ALLOWED USAGE:
 *   - lib/actions/admin.ts (admin-only Server Actions)
 *
 * FORBIDDEN USAGE:
 *   - Client Components (will throw at runtime if imported client-side)
 *   - Server Components (use server.ts instead)
 *   - General Server Actions (use server.ts instead)
 *   - Route Handlers (use server.ts unless admin operation required)
 *
 * SECURITY: The SUPABASE_SERVICE_ROLE_KEY must NEVER appear in client bundles.
 * This file is guarded by env.ts which throws if SERVICE_ROLE_KEY is accessed
 * from a browser context.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } from "@/lib/env";

export function createAdminClient() {
  return createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
