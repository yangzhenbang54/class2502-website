import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { getPeriodLabel, getTodayDayOfWeek, parseCourseSlots } from "@/lib/course-schedule";
import type { CourseSummary } from "@/lib/queries/dashboard";

interface TodayCoursesProps {
  courses: CourseSummary[];
}

export function TodayCourses({ courses }: TodayCoursesProps) {
  if (courses.length === 0) {
    return (
      <EmptyState icon={BookOpen} title="今日暂无课程" description="享受没有课程的一天吧" />
    );
  }

  const today = getTodayDayOfWeek();

  return (
    <div className="flex flex-col">
      {courses.map((course, index) => {
        const firstSlot = parseCourseSlots(course.schedule)
          .filter((slot) => slot.weekday === today)
          .sort((a, b) => a.startPeriod - b.startPeriod)[0];
        const periodLabel = firstSlot ? getPeriodLabel(firstSlot.startPeriod, firstSlot.endPeriod) : null;
        const [startTime] = periodLabel?.split("-") ?? [];
        const courseDetails = [course.classroom, course.teacher].filter(Boolean).join(" · ");

        return (
          <Link
            key={course.id}
            href={`/courses/${course.id}`}
            className="group grid grid-cols-[4.5rem_1.25rem_minmax(0,1fr)] gap-3 border-b border-[var(--dashboard-line)] px-2 py-4 transition-colors hover:bg-[var(--dashboard-paper-muted)] focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:grid-cols-[5.25rem_1.5rem_minmax(0,1fr)_auto] sm:px-3"
          >
            <div className="pt-0.5 text-right">
              <time className="block font-mono text-sm font-semibold tabular-nums text-[var(--dashboard-forest)]">
                {startTime ?? "时间待完善"}
              </time>
              <p className="mt-1 text-xs text-muted-foreground">
                {firstSlot ? `第${firstSlot.startPeriod}—${firstSlot.endPeriod}节` : "节次待完善"}
              </p>
            </div>

            <div className="relative flex justify-center" aria-hidden="true">
              <span
                className="relative z-10 mt-1.5 h-3 w-3 rounded-full border-2 border-[var(--dashboard-paper)]"
                style={{ backgroundColor: course.color ?? "var(--dashboard-sage)" }}
              />
              {index < courses.length - 1 && (
                <span className="absolute bottom-[-1.1rem] top-5 w-px bg-[var(--dashboard-line)]" />
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--dashboard-forest)] group-hover:underline group-focus-visible:underline">
                {course.name}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {courseDetails || "课程信息待完善"}
              </p>
            </div>

            <ChevronRight className="hidden h-4 w-4 self-center text-[var(--dashboard-forest-soft)] sm:block" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        );
      })}

      <Link
        href="/courses"
        className="mt-1 flex items-center justify-center gap-1 px-2 py-3 text-sm text-muted-foreground transition-colors hover:bg-[var(--dashboard-paper-muted)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        查看完整课表
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </Link>
    </div>
  );
}
