import Link from "next/link";
import { Pin } from "lucide-react";
import { NoticeCategoryBadge } from "./notice-category-badge";
import type { NoticeListItem } from "@/lib/queries/notices";

interface NoticeCardProps {
  notice: NoticeListItem;
}

export function NoticeCard({ notice }: NoticeCardProps) {
  return (
    <Link
      href={`/notices/${notice.id}`}
      className="block rounded-2xl border border-white/[0.06] bg-[#0C111A] p-5 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        {notice.is_pinned && (
          <Pin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" strokeWidth={1.5} />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-medium">{notice.title}</h3>
            <NoticeCategoryBadge category={notice.category} />
          </div>
          {notice.summary && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{notice.summary}</p>
          )}
          <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
            {notice.author && <span>{notice.author.name}</span>}
            {notice.published_at && (
              <span>{new Date(notice.published_at).toLocaleDateString("zh-CN")}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
