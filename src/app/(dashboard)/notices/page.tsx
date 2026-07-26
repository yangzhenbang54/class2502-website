import Link from "next/link";
import { Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getNotices } from "@/lib/queries/notices";
import { NoticeQuerySchema } from "@/lib/validations/notices";
import { NoticeList } from "@/components/features/notices/notice-list";
import { NoticeFilters } from "@/components/features/notices/notice-filters";
import { NoticePagination } from "@/components/features/notices/notice-pagination";
import { Button } from "@/components/ui/button";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function NoticesPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;

  const params = NoticeQuerySchema.parse({
    page: raw["page"],
    pageSize: raw["pageSize"],
    category: raw["category"],
    q: raw["q"],
  });

  const { items, total, page, totalPages } = await getNotices(params, user?.role);
  const canCreate = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">通知公告</h1>
          <p className="mt-1 text-sm text-muted-foreground">共 {total} 条通知</p>
        </div>
        {canCreate && (
          <Button asChild>
            <Link href="/notices/new">
              <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} />
              新建通知
            </Link>
          </Button>
        )}
      </div>

      <NoticeFilters />
      <NoticeList notices={items} />
      <NoticePagination page={page} totalPages={totalPages} total={total} />
    </div>
  );
}
