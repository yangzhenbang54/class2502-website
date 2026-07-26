import { MemberCard } from "./member-card";
import { EmptyState } from "@/components/common/empty-state";
import { Users } from "lucide-react";
import type { MemberListItem } from "@/lib/queries/members";

export function MemberList({ members }: { members: MemberListItem[] }) {
  if (members.length === 0) return <EmptyState icon={Users} title="暂无成员" description="当前条件下没有找到成员" />;
  return <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">{members.map((m) => <MemberCard key={m.id} member={m} />)}</div>;
}
