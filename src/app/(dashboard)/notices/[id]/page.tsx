import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Pin } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getNoticeById } from "@/lib/queries/notices";
import { NoticeCategoryBadge } from "@/components/features/notices/notice-category-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteNoticeButton } from "./delete-button";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function NoticeDetailPage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;
  const notice = await getNoticeById(id, user?.role);

  if (!notice) notFound();

  const canEdit =
    user?.role === "admin" || (user?.role === "class_committee" && notice.author_id === user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/notices" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        返回通知列表
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2">
              {notice.is_pinned && <Pin className="h-4 w-4 text-amber-500" strokeWidth={1.5} />}
              <CardTitle className="text-xl">{notice.title}</CardTitle>
            </div>
            <NoticeCategoryBadge category={notice.category} />
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {notice.author && <span>{notice.author.name}</span>}
            {notice.published_at && (
              <span>发布于 {new Date(notice.published_at).toLocaleDateString("zh-CN")}</span>
            )}
            {notice.updated_at !== notice.created_at && (
              <span>· 更新于 {new Date(notice.updated_at).toLocaleDateString("zh-CN")}</span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed">
            {notice.content}
          </div>

          {canEdit && (
            <div className="mt-8 flex gap-3 border-t border-white/[0.06] pt-6">
              <Button variant="outline" asChild>
                <Link href={`/notices/${notice.id}/edit`}>
                  <Pencil className="mr-1.5 h-4 w-4" strokeWidth={1.5} />
                  编辑
                </Link>
              </Button>
              <DeleteNoticeButton noticeId={notice.id} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
