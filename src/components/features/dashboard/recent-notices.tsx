import Link from "next/link";
import { ChevronRight, Pin } from "lucide-react";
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

const noticeDateFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "numeric",
  day: "numeric",
});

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
    <div className="flex flex-col">
      {notices.map((notice) => {
        const badge = CATEGORY_BADGE[notice.category] ?? CATEGORY_BADGE.general!;
        const publishedAt = notice.published_at ? new Date(notice.published_at) : null;
        const publishedDate = publishedAt && !Number.isNaN(publishedAt.getTime())
          ? noticeDateFormatter.format(publishedAt)
          : null;

        return (
          <Link
            key={notice.id}
            href={`/notices/${notice.id}`}
            className="group flex items-center gap-3 border-b border-[var(--dashboard-line)] px-2 py-3 transition-colors hover:bg-[var(--dashboard-paper-muted)] focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-3"
          >
            <Badge variant={badge.variant} className="shrink-0">{badge.label}</Badge>
            {notice.is_pinned && (
              <Pin className="h-3.5 w-3.5 shrink-0 text-[var(--dashboard-amber)]" strokeWidth={1.75} aria-label="置顶" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[var(--dashboard-forest)] group-hover:underline group-focus-visible:underline">
                {notice.title}
              </p>
            </div>
            {publishedDate && (
              <time dateTime={notice.published_at ?? undefined} className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {publishedDate}
              </time>
            )}
          </Link>
        );
      })}

      <Link
        href="/notices"
        className="mt-1 flex items-center justify-center gap-1 px-2 py-3 text-sm text-muted-foreground transition-colors hover:bg-[var(--dashboard-paper-muted)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        查看全部通知
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </Link>
    </div>
  );
}
