import {
  getDashboardStats,
  getRecentNotices,
  getUpcomingActivities,
  getTodayCourses,
} from "@/lib/queries/dashboard";
import { BentoGrid, BentoCard } from "@/components/layout/magic-bento";
import { RecentNotices } from "@/components/features/dashboard/recent-notices";
import { UpcomingActivities } from "@/components/features/dashboard/upcoming-activities";
import { TodayCourses } from "@/components/features/dashboard/today-courses";
import { Users, BookOpen, Bell, Calendar } from "lucide-react";

export default async function DashboardPage() {
  const [stats, notices, activities, courses] = await Promise.all([
    getDashboardStats(),
    getRecentNotices(),
    getUpcomingActivities(),
    getTodayCourses(),
  ]);

  const statItems = [
    { v: stats.studentCount, l: "班级人数", i: Users },
    { v: stats.courseCount, l: "课程数量", i: BookOpen },
    { v: stats.noticeCount, l: "通知数量", i: Bell },
    { v: stats.activityCount, l: "进行中活动", i: Calendar },
  ];

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <BentoGrid>
        {statItems.map((s) => (
          <BentoCard key={s.l} glow>
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <s.i className="h-5 w-5 text-primary" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums">{s.v}</p>
                <p className="text-xs text-muted-foreground">{s.l}</p>
              </div>
            </div>
          </BentoCard>
        ))}
      </BentoGrid>

      {/* Wide notice card */}
      <BentoCard glow highlight>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground">最近通知</h2>
        </div>
        <RecentNotices notices={notices} />
      </BentoCard>

      {/* Two-column bottom */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BentoCard glow>
          <h2 className="mb-4 text-base font-semibold text-foreground">近期活动</h2>
          <UpcomingActivities activities={activities} />
        </BentoCard>
        <BentoCard glow>
          <h2 className="mb-4 text-base font-semibold text-foreground">课程概览</h2>
          <TodayCourses courses={courses} />
        </BentoCard>
      </div>
    </div>
  );
}
