import { Users, BookOpen, Bell, Calendar } from "lucide-react";
import type { DashboardStats } from "@/lib/queries/dashboard";

interface StatsCardsProps { stats: DashboardStats; }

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
        <div key={key} className="flex items-center gap-4 rounded-2xl border border-zinc-200/60 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100">
            <Icon className="h-5 w-5 text-zinc-500" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-2xl font-semibold tabular-nums text-zinc-900">{stats[key]}</p>
            <p className="text-xs font-medium text-zinc-500">{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
