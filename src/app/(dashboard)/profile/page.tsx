import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ProfilePage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">个人资料</h1>
      <Card>
        <CardHeader>
          <CardTitle>基本信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between border-b border-zinc-100 py-2 text-sm">
            <span className="text-muted-foreground">姓名</span>
            <span className="font-medium">{user?.name ?? "—"}</span>
          </div>
          <div className="flex justify-between border-b border-zinc-100 py-2 text-sm">
            <span className="text-muted-foreground">学号</span>
            <span className="font-medium">{user?.studentId ?? "—"}</span>
          </div>
          <div className="flex justify-between border-b border-zinc-100 py-2 text-sm">
            <span className="text-muted-foreground">身份</span>
            <span className="font-medium">{user?.roleName ?? "—"}</span>
          </div>
          {user?.profile && (
            <>
              <div className="flex justify-between border-b border-zinc-100 py-2 text-sm">
                <span className="text-muted-foreground">昵称</span>
                <span className="font-medium">{user.profile.nickname || "—"}</span>
              </div>
              <div className="flex justify-between border-b border-zinc-100 py-2 text-sm">
                <span className="text-muted-foreground">家乡</span>
                <span className="font-medium">{user.profile.hometown || "—"}</span>
              </div>
              <div className="flex justify-between py-2 text-sm">
                <span className="text-muted-foreground">简介</span>
                <span className="max-w-xs text-right font-medium">{user.profile.bio || "—"}</span>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
