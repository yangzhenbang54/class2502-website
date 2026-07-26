import Link from "next/link";
import { ChevronRight, MapPin, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/empty-state";
import { Calendar } from "lucide-react";
import type { ActivitySummary } from "@/lib/queries/dashboard";

interface UpcomingActivitiesProps {
  activities: ActivitySummary[];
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

  return (
    <div className="flex flex-col gap-2">
      {activities.map((activity) => (
        <Link
          key={activity.id}
          href={`/activities/${activity.id}`}
          className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#0C111A] p-4 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-semibold text-primary">
            {new Date(activity.start_time).getDate()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{activity.title}</p>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" strokeWidth={1.5} />
              {new Date(activity.start_time).toLocaleDateString("zh-CN")}
              {activity.location && (
                <>
                  <MapPin className="h-3 w-3" strokeWidth={1.5} />
                  <span className="truncate">{activity.location}</span>
                </>
              )}
            </div>
          </div>
          <Badge variant={activity.status === "open" ? "success" : "primary"}>
            {activity.status === "open" ? "报名中" : "进行中"}
          </Badge>
        </Link>
      ))}
      <Link
        href="/activities"
        className="flex items-center justify-center gap-1 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        查看全部活动
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
      </Link>
    </div>
  );
}
