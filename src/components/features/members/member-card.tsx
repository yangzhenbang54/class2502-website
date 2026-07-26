import Link from "next/link";
import { MemberRoleBadge } from "./member-role-badge";
import type { MemberListItem } from "@/lib/queries/members";

const BG_COLORS = ["bg-blue-950/40 text-blue-600","bg-green-50 text-green-600","bg-amber-50 text-amber-600","bg-purple-50 text-purple-600","bg-rose-50 text-rose-600"];

export function MemberCard({ member }: { member: MemberListItem }) {
  const bg = BG_COLORS[member.student_id.charCodeAt(member.student_id.length-1) % BG_COLORS.length]!;
  return (
    <Link href={`/members/${member.id}`} className="flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-[#0C111A] p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-medium ${bg}`}>{member.name.charAt(0)}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2"><span className="truncate text-sm font-medium">{member.name}</span><MemberRoleBadge studentId={member.student_id} role={member.role} /></div>
        <p className="text-xs text-muted-foreground">{member.student_id}{member.profiles?.nickname ? ` · ${member.profiles.nickname}` : ""}</p>
      </div>
    </Link>
  );
}
