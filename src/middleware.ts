/**
 * Next.js Middleware — Supabase session refresh + route protection.
 *
 * Layer 2 of defense-in-depth (per 07_Security.md):
 * - Refreshes the Supabase auth session cookie on every navigation
 * - Public pages are available without an account.
 * - Existing sessions are still refreshed so administrators and committee
 *   members can use protected write actions.
 */
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
    process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  // Refresh any existing session cookie; visitors without a session continue
  // through as public guests.
  await supabase.auth.getUser();

  // Login is intentionally removed; keep old bookmarks working by sending
  // them directly to the public dashboard.
  if (pathname.startsWith("/login")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
