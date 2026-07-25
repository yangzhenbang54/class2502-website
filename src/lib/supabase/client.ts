/**
 * Browser Supabase Client.
 *
 * Usage: Client Components only.
 * Permissions: Restricted by RLS (uses anon key).
 * NEVER use service_role key here.
 */
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

export function createClient() {
  return createBrowserClient<Database>(
    process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
    process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]!
  );
}
