import Link from "next/link";
import { Pin, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/empty-state";
import type { NoticeWithAuthor } from "@/lib/queries/dashboard";

interface RecentNoticesProps {
  notices: NoticeWithAuthor[];
}

const CATEGORY_BADGE: Record<string, { variant: "warning" | "primary" | "default"; label: string }> = {
  urgent: { variant: "warning", label: "紧急" },
  activity: { variant: "primary", label: "活动" },
  academic: { variant: "primary", label: "学术" },
  general: { variant: "default", label: "通知" },
};

export function RecentNotices({ notices }: RecentNoticesProps) {
  if (notices.length === 0) {
    return (
      <EmptyState
        icon={Pin}
        title="暂无通知"
        description="有新通知时会在这里显示"
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {notices.map((notice) => {
        const badge = CATEGORY_BADGE[notice.category] ?? CATEGORY_BADGE["general"]!;
        return (
          <Link
            key={notice.id}
            href={`/notices/${notice.id}`}
            className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#0C111A] p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            {notice.is_pinned && (
              <Pin className="h-4 w-4 shrink-0 text-amber-500" strokeWidth={1.5} />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{notice.title}</p>
              {notice.published_at && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {new Date(notice.published_at).toLocaleDateString("zh-CN")}
                </p>
              )}
            </div>
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </Link>
        );
      })}
      <Link
        href="/notices"
        className="flex items-center justify-center gap-1 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        查看全部通知
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
      </Link>
    </div>
  );
}
