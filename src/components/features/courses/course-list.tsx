import { CourseCard } from "./course-card";
import { EmptyState } from "@/components/common/empty-state";
import { BookOpen } from "lucide-react";
import type { CourseListItem } from "@/lib/queries/courses";

interface CourseListProps {
  courses: CourseListItem[];
}

export function CourseList({ courses }: CourseListProps) {
  if (courses.length === 0) {
    return <EmptyState icon={BookOpen} title="暂无课程" description="当前筛选条件下没有找到课程" />;
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
    </div>
  );
}
