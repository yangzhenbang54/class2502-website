import { Users, BookOpen, Bell, Calendar } from "lucide-react";
import type { DashboardStats } from "@/lib/queries/dashboard";
import { AnimatedCard } from "@/components/ui/animated-card";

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
        <AnimatedCard key={key} className="flex items-center gap-4 p-5" glowColor="rgba(59,130,246,0.06)">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
            <Icon className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-2xl font-semibold tabular-nums text-foreground">{stats[key]}</p>
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
          </div>
        </AnimatedCard>
      ))}
    </div>
  );
}
