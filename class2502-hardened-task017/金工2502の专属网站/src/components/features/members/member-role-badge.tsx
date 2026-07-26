import { Badge } from "@/components/ui/badge";
import { getCommitteePosition } from "@/lib/committee";

export function MemberRoleBadge({ studentId, role }: { studentId: string; role?: { slug: string; name: string } | null }) {
  const position = getCommitteePosition(studentId);
  if (position) return <Badge variant="primary">{position}</Badge>;
  if (role?.slug === "admin") return <Badge variant="primary">管理员</Badge>;
  // 普通学生不显示标签
  return null;
}
