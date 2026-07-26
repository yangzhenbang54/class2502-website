import Link from "next/link";
import { MapPin, User } from "lucide-react";
import { parseCourseSchedule, getDayLabel, getTimeRange } from "@/lib/course-schedule";
import type { CourseListItem } from "@/lib/queries/courses";

interface CourseCardProps {
  course: CourseListItem;
}

export function CourseCard({ course }: CourseCardProps) {
  const schedule = parseCourseSchedule(course.schedule);

  return (
    <Link
      href={`/courses/${course.id}`}
      className="block rounded-2xl border border-zinc-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <div
          className="h-3 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: course.color ?? "#3B82F6" }}
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium">{course.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            {course.teacher && (
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" strokeWidth={1.5} /> {course.teacher}
              </span>
            )}
            {course.classroom && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" strokeWidth={1.5} /> {course.classroom}
              </span>
            )}
          </div>
          {schedule && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              {getDayLabel(schedule)} {getTimeRange(schedule)}
            </p>
          )}
        </div>
        {course.course_type && (
          <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
            {course.course_type}
          </span>
        )}
      </div>
    </Link>
  );
}
