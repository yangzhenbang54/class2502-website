import { getCurrentUser } from "@/lib/auth";
import { NoticeForm } from "@/components/features/notices/notice-form";
import { Card, CardContent } from "@/components/ui/card";

export default async function NewNoticePage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "class_committee" && user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">新建通知</h1>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">仅班委和管理员可以创建通知</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">新建通知</h1>
      <NoticeForm />
    </div>
  );
}
