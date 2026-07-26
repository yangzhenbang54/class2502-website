import Link from "next/link";
import { MapPin, Clock, Users } from "lucide-react";
import { ActivityStatusBadge } from "./activity-status-badge";
import type { ActivityListItem } from "@/lib/queries/activities";

export function ActivityCard({ activity }: { activity: ActivityListItem }) {
  return (
    <Link href={`/activities/${activity.id}`} className="block rounded-2xl border border-white/[0.06] bg-[#0C111A] p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <h3 className="truncate text-sm font-medium">{activity.title}</h3>
        <ActivityStatusBadge status={activity.status} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><Clock className="h-3 w-3" strokeWidth={1.5} />{new Date(activity.start_time).toLocaleDateString("zh-CN")}</span>
        {activity.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" strokeWidth={1.5} />{activity.location}</span>}
        <span className="flex items-center gap-1"><Users className="h-3 w-3" strokeWidth={1.5} />{activity.member_count}{activity.max_participants ? `/${activity.max_participants}` : ""}人</span>
      </div>
    </Link>
  );
}
