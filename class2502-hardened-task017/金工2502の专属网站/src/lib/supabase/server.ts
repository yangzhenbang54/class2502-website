/**
 * Server Supabase Client.
 *
 * Usage: Server Components, Server Actions, Route Handlers.
 * Permissions: Restricted by RLS (uses anon key).
 * Session: Reads auth cookies from the request.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
    process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // The `setAll` method may be called from a Server Component.
            // This can be ignored if middleware is handling session refresh.
          }
        },
      },
    }
  );
}
