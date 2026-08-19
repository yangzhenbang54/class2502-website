import { DashboardMasthead } from "@/components/features/dashboard/dashboard-masthead";
import { DashboardReveal } from "@/components/features/dashboard/dashboard-reveal";
import { RecentNotices } from "@/components/features/dashboard/recent-notices";
import { StatsCards } from "@/components/features/dashboard/stats-cards";
import { UpcomingActivities } from "@/components/features/dashboard/upcoming-activities";
import { TodayCourses } from "@/components/features/dashboard/today-courses";
import {
  getDashboardStats,
  getRecentNotices,
  getUpcomingActivities,
  getTodayCourses,
} from "@/lib/queries/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, notices, activities, courses] = await Promise.all([
    getDashboardStats(),
    getRecentNotices(),
    getUpcomingActivities(),
    getTodayCourses(),
  ]);

  return (
    <div className="relative isolate">
      <div
        aria-hidden="true"
        className="dashboard-ambient pointer-events-none absolute -left-16 top-12 -z-10 h-28 w-28 rounded-full bg-[var(--dashboard-sage)]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="dashboard-ambient pointer-events-none absolute -right-12 top-72 -z-10 h-24 w-24 rounded-full bg-[var(--dashboard-amber)]/10 blur-3xl"
      />

      <DashboardReveal>
        <DashboardMasthead />
      </DashboardReveal>

      <DashboardReveal delay={0.08}>
        <StatsCards stats={stats} />
      </DashboardReveal>

      <div className="mt-7 grid grid-cols-1 gap-x-12 gap-y-7 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.75fr)]">
        <DashboardReveal delay={0.16}>
          <section aria-labelledby="today-courses-heading">
            <div className="flex items-baseline justify-between gap-4 border-b-2 border-[var(--dashboard-forest)] pb-3">
              <h2
                id="today-courses-heading"
                className="text-lg font-semibold tracking-[-0.025em] text-[var(--dashboard-forest)]"
              >
                今日课表
              </h2>
              <p className="shrink-0 text-sm text-[var(--dashboard-forest-soft)]">
                共 {courses.length} 门
              </p>
            </div>
            <TodayCourses courses={courses} />
          </section>
        </DashboardReveal>

        <DashboardReveal delay={0.24} className="space-y-7">
          <section aria-labelledby="recent-notices-heading">
            <div className="border-b-2 border-[var(--dashboard-forest)] pb-3">
              <h2
                id="recent-notices-heading"
                className="text-lg font-semibold tracking-[-0.025em] text-[var(--dashboard-forest)]"
              >
                最新通知
              </h2>
            </div>
            <RecentNotices notices={notices} />
          </section>

          <section aria-labelledby="upcoming-activities-heading">
            <div className="border-b-2 border-[var(--dashboard-line)] pb-3">
              <h2
                id="upcoming-activities-heading"
                className="text-lg font-semibold tracking-[-0.025em] text-[var(--dashboard-forest)]"
              >
                临近活动
              </h2>
            </div>
            <UpcomingActivities activities={activities} />
          </section>
        </DashboardReveal>
      </div>
    </div>
  );
}
