import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getNoticeById } from "@/lib/queries/notices";
import { NoticeForm } from "@/components/features/notices/notice-form";
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditNoticePage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;

  if (!user || (user.role !== "class_committee" && user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">编辑通知</h1>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">仅班委和管理员可以编辑通知</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const notice = await getNoticeById(id, user.role);

  if (!notice) notFound();

  // Ownership check (admin can edit all, committee only own)
  if (user.role !== "admin" && notice.author_id !== user.id) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">编辑通知</h1>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">您只能编辑自己创建的通知</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">编辑通知</h1>
      <NoticeForm notice={notice} />
    </div>
  );
}
