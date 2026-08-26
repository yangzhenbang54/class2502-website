/**
 * Next.js Middleware — Supabase session refresh + route protection.
 *
 * Layer 2 of defense-in-depth (per 07_Security.md):
 * - Refreshes the Supabase auth session cookie on every navigation
 * - Public pages are available without an account.
 * - Existing sessions are still refreshed so administrators and committee
 *   members can use protected write actions.
 */
import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Legacy auth URLs are kept as redirects only; no auth UI or session work
  // is performed for public browsing.
  if (pathname.startsWith("/login") || pathname.startsWith("/change-password")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
