import { createClient } from "@/lib/supabase/server";

/**
 * Pure audit logging utility. Called by admin Server Actions.
 * Never throws — audit failure does not block business operations.
 * Business operations that MUST NOT proceed without audit should
 * check the return value and handle failure explicitly.
 */

/** Strip sensitive fields: passwords, tokens, keys, secrets */
export function sanitizeAuditData(data?: Record<string, unknown>): Record<string, unknown> {
  if (!data) return {};
  const safe: Record<string, unknown> = {};
  const blocked = ["password", "tempPassword", "token", "secret", "key", "refresh_token", "access_token", "temp_password"];
  for (const [k, v] of Object.entries(data)) {
    if (blocked.some((b) => k.toLowerCase().includes(b))) continue;
    if (typeof v === "string" && v.length > 200) { safe[k] = v.slice(0, 200) + "..."; continue; }
    if (typeof v === "object" && v !== null) { safe[k] = sanitizeAuditData(v as Record<string, unknown>); continue; }
    safe[k] = v;
  }
  return safe;
}

export async function writeAuditLog(
  adminId: string,
  action: string,
  targetType?: string,
  targetId?: string,
  before?: Record<string, unknown>,
  after?: Record<string, unknown>,
  meta?: Record<string, unknown>
): Promise<boolean> {
  try {
    const supabase = await createClient();
    const insertData = {
      admin_id: adminId, action,
      target_type: targetType ?? null, target_id: targetId ?? null,
      before_data: sanitizeAuditData(before),
      after_data: sanitizeAuditData(after),
      metadata: meta ? sanitizeAuditData(meta) : {},
    };
    const { error } = await supabase.from("admin_audit_logs").insert(insertData as never);
    if (error) { console.error("[audit write failed]", error); return false; }
    return true;
  } catch (e) { console.error("[audit write failed]", e); return false; }
}
