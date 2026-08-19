import Link from "next/link";
import { Calendar, ChevronRight, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/empty-state";
import type { ActivitySummary } from "@/lib/queries/dashboard";

interface UpcomingActivitiesProps {
  activities: ActivitySummary[];
}

const activityDateFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "long",
  day: "numeric",
});

const activityDayFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  day: "numeric",
});

function getActivityStatus(status: string) {
  if (status === "open") return { label: "报名中", variant: "success" as const };
  if (status === "ongoing") return { label: "进行中", variant: "primary" as const };
  return { label: status, variant: "default" as const };
}

export function UpcomingActivities({ activities }: UpcomingActivitiesProps) {
  if (activities.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title="暂无活动"
        description="有新的活动时会在这里显示"
      />
    );
  }

  const featuredActivity = activities[0]!;
  const featuredDate = new Date(featuredActivity.start_time);
  const hasFeaturedDate = !Number.isNaN(featuredDate.getTime());
  const featuredStatus = getActivityStatus(featuredActivity.status);

  return (
    <div className="flex flex-col gap-2">
      <Link
        href={`/activities/${featuredActivity.id}`}
        className="group grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 rounded-[14px] border border-[var(--dashboard-line)] bg-white/45 p-4 backdrop-blur-md transition-all hover:bg-white/60 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:p-5"
      >
        <div className="flex h-14 w-14 flex-col items-center justify-center rounded-xl border border-[var(--dashboard-line)] bg-[var(--dashboard-paper)] text-[var(--dashboard-forest)] sm:h-16 sm:w-16">
          <span className="text-xl font-semibold leading-none tabular-nums">
            {hasFeaturedDate ? activityDayFormatter.format(featuredDate) : "—"}
          </span>
          <span className="mt-1 text-[10px] font-medium tracking-[0.12em] text-[var(--dashboard-forest-soft)]">日期</span>
        </div>
        <div className="min-w-0 self-center">
          <div className="flex items-start justify-between gap-3">
            <p className="truncate text-base font-semibold text-[var(--dashboard-forest)] group-hover:underline group-focus-visible:underline">
              {featuredActivity.title}
            </p>
            <Badge variant={featuredStatus.variant} className="shrink-0">{featuredStatus.label}</Badge>
          </div>
          {hasFeaturedDate && (
            <time dateTime={featuredActivity.start_time} className="mt-2 block text-sm text-muted-foreground">
              {activityDateFormatter.format(featuredDate)}
            </time>
          )}
          {featuredActivity.location && (
            <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="truncate">{featuredActivity.location}</span>
            </p>
          )}
        </div>
      </Link>

      {activities.length > 1 && (
        <div className="flex flex-col">
          {activities.slice(1).map((activity) => {
            const activityDate = new Date(activity.start_time);
            const hasActivityDate = !Number.isNaN(activityDate.getTime());
            const status = getActivityStatus(activity.status);

            return (
              <Link
                key={activity.id}
                href={`/activities/${activity.id}`}
                className="group flex items-center gap-3 border-b border-[var(--dashboard-line)] px-2 py-3 transition-colors hover:bg-[var(--dashboard-paper-muted)] focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-3"
              >
                <time dateTime={hasActivityDate ? activity.start_time : undefined} className="w-10 shrink-0 text-center text-sm font-semibold tabular-nums text-[var(--dashboard-forest)]">
                  {hasActivityDate ? activityDayFormatter.format(activityDate) : "—"}
                </time>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--dashboard-forest)] group-hover:underline group-focus-visible:underline">
                    {activity.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {hasActivityDate ? activityDateFormatter.format(activityDate) : "日期待定"}
                    {activity.location ? ` · ${activity.location}` : ""}
                  </p>
                </div>
                <Badge variant={status.variant} className="shrink-0">{status.label}</Badge>
              </Link>
            );
          })}
        </div>
      )}

      <Link
        href="/activities"
        className="flex items-center justify-center gap-1 px-2 py-3 text-sm text-muted-foreground transition-colors hover:bg-[var(--dashboard-paper-muted)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        查看全部活动
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </Link>
    </div>
  );
}
