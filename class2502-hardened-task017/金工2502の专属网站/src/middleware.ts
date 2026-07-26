/**
 * Next.js Middleware — Supabase session refresh + route protection.
 *
 * Layer 2 of defense-in-depth (per 07_Security.md):
 * - Refreshes the Supabase auth session cookie on every navigation
 * - Redirects unauthenticated users away from protected routes
 * - Redirects authenticated users away from auth pages (/login)
 * - Allows first-time password change flow (/change-password)
 */
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/profile", "/notices", "/courses", "/resources", "/members", "/albums", "/activities", "/files"];
const AUTH_PREFIXES = ["/login"];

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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isAuthPage = AUTH_PREFIXES.some((p) => pathname.startsWith(p));
  const isChangePassword = pathname.startsWith("/change-password");

  if (isProtected && !user) {
    // Unauthenticated → redirect to login
    const redirectUrl = new URL("/login", request.url);
    return NextResponse.redirect(redirectUrl);
  }

  let account:
    | { password_changed_at: string | null; is_active: boolean }
    | null
    | undefined;

  if (user && (isAuthPage || isProtected)) {
    const { data } = await supabase
      .from("students")
      .select("password_changed_at, is_active")
      .eq("id", user.id)
      .maybeSingle();
    account = data;

    if (!account || !account.is_active) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  if (user && isAuthPage) {
    if (account && !account.password_changed_at) {
      return NextResponse.redirect(new URL("/change-password", request.url));
    }

    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (user && isProtected && !isChangePassword) {
    if (account && !account.password_changed_at) {
      return NextResponse.redirect(new URL("/change-password", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
