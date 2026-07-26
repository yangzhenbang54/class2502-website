import { Badge } from "@/components/ui/badge";

const MAP: Record<string, { v: "primary"|"default"; l: string }> = { admin: { v: "primary", l: "管理员" }, class_committee: { v: "primary", l: "班委" }, student: { v: "default", l: "同学" } };
export function MemberRoleBadge({ role }: { role?: { slug: string; name: string } | null }) {
  const c = MAP[role?.slug ?? ""] ?? MAP["student"]!;
  return <Badge variant={c.v}>{role?.name ?? c.l}</Badge>;
}
