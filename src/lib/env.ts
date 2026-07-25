/**
 * Environment variable validation.
 * Throws clear errors at startup if required variables are missing.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Check your .env.local file.`
    );
  }
  return value;
}

/** Supabase project URL (safe for client) */
export const SUPABASE_URL = requireEnv("NEXT_PUBLIC_SUPABASE_URL");

/** Supabase anonymous key (safe for client, restricted by RLS) */
export const SUPABASE_ANON_KEY = requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

/** Supabase service role key (SERVER ONLY - bypasses RLS) */
export const SUPABASE_SERVICE_ROLE_KEY = (() => {
  if (typeof window !== "undefined") {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY accessed from client code. This is a security violation."
    );
  }
  return requireEnv("SUPABASE_SERVICE_ROLE_KEY");
})();

/** Auth domain for student ID → email mapping */
export const AUTH_DOMAIN =
  process.env["NEXT_PUBLIC_AUTH_DOMAIN"] ?? "@class2502.njue.edu.cn";

/** Site URL */
export const SITE_URL =
  process.env["NEXT_PUBLIC_SITE_URL"] ?? "http://localhost:3000";
