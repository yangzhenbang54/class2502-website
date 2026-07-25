export const dynamic = "force-dynamic";

import { getCurrentUser } from "@/lib/auth";
import {
  getDashboardStats,
  getRecentNotices,
  getUpcomingActivities,
  getTodayCourses,
} from "@/lib/queries/dashboard";
import { WelcomeCard } from "@/components/features/dashboard/welcome-card";
import { StatsCards } from "@/components/features/dashboard/stats-cards";
import { RecentNotices } from "@/components/features/dashboard/recent-notices";
import { UpcomingActivities } from "@/components/features/dashboard/upcoming-activities";
import { TodayCourses } from "@/components/features/dashboard/today-courses";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  const [stats, notices, activities, courses] = await Promise.all([
    getDashboardStats(),
    getRecentNotices(),
    getUpcomingActivities(),
    getTodayCourses(),
  ]);

  return (
    <div className="space-y-8">
      {user && <WelcomeCard user={user} />}
      <StatsCards stats={stats} />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">最近通知</h2>
        <RecentNotices notices={notices} />
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">近期活动</h2>
          <UpcomingActivities activities={activities} />
        </section>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">课程概览</h2>
          <TodayCourses courses={courses} />
        </section>
      </div>
    </div>
  );
}
