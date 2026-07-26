import Link from "next/link"; import { notFound } from "next/navigation"; import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth"; import { getMemberById } from "@/lib/queries/members";
import { MemberRoleBadge } from "@/components/features/members/member-role-badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Props { params: Promise<{ id: string }>; }

const BG_COLORS = ["bg-blue-950/40 text-blue-600","bg-green-50 text-green-600","bg-amber-50 text-amber-600","bg-purple-50 text-purple-600","bg-rose-50 text-rose-600"];

export default async function MemberDetailPage({ params }: Props) {
  await getCurrentUser(); const { id } = await params;
  const member = await getMemberById(id); if (!member) notFound();
  const bg = BG_COLORS[member.student_id.charCodeAt(member.student_id.length-1) % BG_COLORS.length]!;

  return <div className="mx-auto max-w-2xl space-y-6">
    <Link href="/members" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" strokeWidth={1.5} />返回成员列表</Link>
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <div className={`flex h-14 w-14 items-center justify-center rounded-full text-xl font-medium ${bg}`}>{member.name.charAt(0)}</div>
          <div>
            <div className="flex items-center gap-2"><h1 className="text-lg font-semibold">{member.name}</h1><MemberRoleBadge studentId={member.student_id} role={member.role} /></div>
            <p className="text-sm text-muted-foreground">{member.student_id}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {member.profiles?.nickname && <div className="flex justify-between border-b border-white/[0.06] py-2 text-sm"><span className="text-muted-foreground">昵称</span><span>{member.profiles.nickname}</span></div>}
        {member.profiles?.bio && <div className="flex justify-between border-b border-white/[0.06] py-2 text-sm"><span className="text-muted-foreground">简介</span><span>{member.profiles.bio}</span></div>}
        {member.profiles?.hometown && <div className="flex justify-between border-b border-white/[0.06] py-2 text-sm"><span className="text-muted-foreground">家乡</span><span>{member.profiles.hometown}</span></div>}
        {member.profiles?.hobbies && member.profiles.hobbies.length > 0 && <div className="flex justify-between border-b border-white/[0.06] py-2 text-sm"><span className="text-muted-foreground">爱好</span><div className="flex flex-wrap gap-1">{member.profiles.hobbies.map((h)=><Badge key={h} variant="default">{h}</Badge>)}</div></div>}
      </CardContent>
    </Card>
  </div>;
}
