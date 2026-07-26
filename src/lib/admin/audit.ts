import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/types/database";

type AuditInsert =
  Database["public"]["Tables"]["admin_audit_logs"]["Insert"];

/**
 * Pure audit logging utility. Called by admin Server Actions.
 * Never throws — audit failure does not block business operations.
 * Business operations that MUST NOT proceed without audit should
 * check the return value and handle failure explicitly.
 */

/** Strip sensitive fields: passwords, tokens, keys, secrets */
export function sanitizeAuditData(
  data?: Record<string, unknown>
): { [key: string]: Json | undefined } {
  if (!data) return {};
  const safe: { [key: string]: Json | undefined } = {};
  const blocked = ["password", "tempPassword", "token", "secret", "key", "refresh_token", "access_token", "temp_password"];
  for (const [k, v] of Object.entries(data)) {
    if (blocked.some((b) => k.toLowerCase().includes(b))) continue;
    if (typeof v === "string" && v.length > 200) { safe[k] = v.slice(0, 200) + "..."; continue; }
    if (v === null || typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      safe[k] = v;
      continue;
    }
    if (Array.isArray(v)) {
      safe[k] = v.map((item) => {
        if (item === null || typeof item === "string" || typeof item === "number" || typeof item === "boolean") {
          return item;
        }
        if (typeof item === "object") {
          return sanitizeAuditData(item as Record<string, unknown>);
        }
        return String(item);
      });
      continue;
    }
    if (typeof v === "object" && v !== null) { safe[k] = sanitizeAuditData(v as Record<string, unknown>); continue; }
    safe[k] = String(v);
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
    const supabase = createAdminClient();
    const insertData: AuditInsert = {
      admin_id: adminId, action,
      target_type: targetType ?? null, target_id: targetId ?? null,
      before_data: sanitizeAuditData(before),
      after_data: sanitizeAuditData(after),
      metadata: meta ? sanitizeAuditData(meta) : {},
    };
    const { error } = await supabase
      .from("admin_audit_logs")
      .insert(insertData);
    if (error) { console.error("[audit write failed]", error); return false; }
    return true;
  } catch (e) { console.error("[audit write failed]", e); return false; }
}
