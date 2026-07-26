import Link from "next/link";
import { ChevronRight, MapPin, User } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { BookOpen } from "lucide-react";
import { parseCourseSlots, getSlotLabel } from "@/lib/course-schedule";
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

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => {
        const slots = parseCourseSlots(course.schedule);
        return (
          <Link
            key={course.id}
            href={`/courses/${course.id}`}
            className="flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-[#0C111A] p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: course.color ?? "#3B82F6" }} />
              <p className="truncate text-sm font-medium">{course.name}</p>
            </div>
            <div className="flex flex-col gap-1 text-xs text-muted-foreground">
              {course.teacher && (
                <span className="flex items-center gap-1.5"><User className="h-3 w-3" strokeWidth={1.5} />{course.teacher}</span>
              )}
              {course.classroom && (
                <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3" strokeWidth={1.5} />{course.classroom}</span>
              )}
              {slots.length > 0 && slots.slice(0, 2).map((s, i) => (
                <span key={i}>{getSlotLabel(s)}</span>
              ))}
              {slots.length > 2 && <span className="text-[#6F7A8C]">还有 {slots.length - 2} 个时间段</span>}
            </div>
          </Link>
        );
      })}
      <Link href="/courses" className="flex items-center justify-center gap-1 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground md:col-span-2 lg:col-span-3">
        查看全部课程<ChevronRight className="h-4 w-4" strokeWidth={1.5} />
      </Link>
    </div>
  );
}
