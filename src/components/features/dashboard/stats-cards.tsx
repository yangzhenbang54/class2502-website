import { Users, BookOpen, Bell, Calendar } from "lucide-react";
import type { DashboardStats } from "@/lib/queries/dashboard";

interface StatsCardsProps {
  stats: DashboardStats;
}

const STAT_ITEMS = [
  { key: "studentCount" as const, label: "班级人数", icon: Users },
  { key: "courseCount" as const, label: "课程数量", icon: BookOpen },
  { key: "noticeCount" as const, label: "通知数量", icon: Bell },
  { key: "activityCount" as const, label: "进行中活动", icon: Calendar },
] as const;

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {STAT_ITEMS.map(({ key, label, icon: Icon }) => (
        <div
          key={key}
          className="flex flex-col gap-2 rounded-2xl border border-zinc-100 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
          </div>
          <p className="text-2xl font-semibold tabular-nums">{stats[key]}</p>
        </div>
      ))}
    </div>
  );
}
