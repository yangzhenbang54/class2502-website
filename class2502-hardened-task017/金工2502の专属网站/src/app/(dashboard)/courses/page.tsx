import Link from "next/link";
import { Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCourses } from "@/lib/queries/courses";
import { CourseQuerySchema } from "@/lib/validations/courses";
import { CourseList } from "@/components/features/courses/course-list";
import { CourseFilters } from "@/components/features/courses/course-filters";
import { Button } from "@/components/ui/button";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CoursesPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;
  const params = CourseQuerySchema.parse({ q: raw["q"], day: raw["day"] ? Number(raw["day"]) : undefined });
  const courses = await getCourses(params);
  const canCreate = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">课程中心</h1>
          <p className="mt-1 text-sm text-muted-foreground">共 {courses.length} 门课程</p>
        </div>
        {canCreate && (
          <Button asChild>
            <Link href="/courses/new"><Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} />新建课程</Link>
          </Button>
        )}
      </div>
      <CourseFilters />
      <CourseList courses={courses} />
    </div>
  );
}
