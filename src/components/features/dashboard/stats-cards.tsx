import { Users, BookOpen, Bell, Calendar } from "lucide-react";
import { AnimatedNumber } from "@/components/motion/animated-number";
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
    <section
      aria-label="班级数据"
      className="grid grid-cols-2 border-y border-[var(--dashboard-line)] lg:grid-cols-4"
    >
      {STAT_ITEMS.map(({ key, label, icon: Icon }) => (
        <div
          key={key}
          className="flex min-w-0 items-center gap-3 border-r border-[var(--dashboard-line)] px-4 py-5 transition-colors hover:bg-[var(--dashboard-paper-muted)] even:border-r-0 lg:even:border-r lg:last:border-r-0"
        >
          <Icon
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-[var(--dashboard-sage)]"
            strokeWidth={1.5}
          />
          <div className="min-w-0">
            <AnimatedNumber
              value={stats[key]}
              className="block text-2xl font-semibold tabular-nums text-foreground"
            />
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">{label}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
