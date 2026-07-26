import { Badge } from "@/components/ui/badge";
import { getCommitteePosition } from "@/lib/committee";

export function MemberRoleBadge({ studentId, role: _role }: { studentId: string; role?: { slug: string; name: string } | null }) {
  const position = getCommitteePosition(studentId);
  if (position) return <Badge variant="primary">{position}</Badge>;
  return null;
}
