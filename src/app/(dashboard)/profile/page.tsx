import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForm } from "@/components/features/members/profile-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MemberRoleBadge } from "@/components/features/members/member-role-badge";
import { KeyRound } from "lucide-react";

const BG_COLORS = ["bg-blue-950/40 text-blue-600","bg-green-50 text-green-600","bg-amber-50 text-amber-600","bg-purple-50 text-purple-600","bg-rose-50 text-rose-600"];

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const bg = BG_COLORS[(user.studentId?.charCodeAt(user.studentId.length-1) ?? 0) % BG_COLORS.length]!;

  return <div className="mx-auto max-w-2xl space-y-6">
    <h1 className="text-2xl font-semibold">个人资料</h1>

    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <div className={`flex h-14 w-14 items-center justify-center rounded-full text-xl font-medium ${bg}`}>{user.name.charAt(0)}</div>
          <div>
            <div className="flex items-center gap-2"><h2 className="text-lg font-semibold">{user.name}</h2><MemberRoleBadge studentId={user.studentId} role={{ slug: user.role, name: user.roleName }} /></div>
            <p className="text-sm text-muted-foreground">学号 {user.studentId}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between border-b border-white/[0.06] py-2 text-sm"><span className="text-muted-foreground">邮箱</span><span>{user.email || "—"}</span></div>
        {user.profile && (
          <>
            <div className="flex justify-between border-b border-white/[0.06] py-2 text-sm"><span className="text-muted-foreground">昵称</span><span>{user.profile.nickname || "—"}</span></div>
            <div className="flex justify-between border-b border-white/[0.06] py-2 text-sm"><span className="text-muted-foreground">家乡</span><span>{user.profile.hometown || "—"}</span></div>
            <div className="flex justify-between py-2 text-sm"><span className="text-muted-foreground">爱好</span><span>{(user.profile.hobbies ?? []).length > 0 ? (user.profile.hobbies ?? []).join("、") : "—"}</span></div>
          </>
        )}
        <div className="flex gap-3 pt-2">
          <Button asChild variant="outline"><Link href="/profile/change-password"><KeyRound className="mr-1.5 h-4 w-4" strokeWidth={1.5} />修改密码</Link></Button>
        </div>
      </CardContent>
    </Card>

    <ProfileForm profile={user.profile} />
  </div>;
}
