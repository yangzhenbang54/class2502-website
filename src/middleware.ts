/**
 * Next.js Middleware for Supabase session refresh and route protection.
 *
 * This middleware runs on every matched request and:
 * 1. Refreshes the Supabase auth session (so cookies stay fresh)
 * 2. Provides a skeleton for route-based access control (extended in TASK-004)
 *
 * Per 07_Security.md: Layer 2 — Supabase Auth session validation.
 */
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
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

  // Refresh session — keeps the auth cookie fresh on every navigation.
  // This does NOT block unauthenticated users; it just ensures that if
  // a session exists, the cookie stays valid.
  await supabase.auth.getUser();

  // Route protection skeleton (extended in TASK-004):
  // const { data: { user } } = await supabase.auth.getUser();
  // const isAuthRoute = request.nextUrl.pathname.startsWith("/login");
  // const isProtectedRoute = request.nextUrl.pathname.startsWith("/(dashboard)");
  // if (!user && isProtectedRoute) → redirect to /login
  // if (user && isAuthRoute) → redirect to /

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - Public files (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
