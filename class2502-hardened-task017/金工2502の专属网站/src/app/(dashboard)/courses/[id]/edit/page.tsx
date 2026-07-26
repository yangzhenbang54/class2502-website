import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCourseById } from "@/lib/queries/courses";
import { CourseForm } from "@/components/features/courses/course-form";
import { Card, CardContent } from "@/components/ui/card";

interface Props { params: Promise<{ id: string }>; }

export default async function EditCoursePage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;

  if (!user || (user.role !== "class_committee" && user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">编辑课程</h1>
        <Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">仅班委和管理员可以编辑课程</p></CardContent></Card>
      </div>
    );
  }

  const course = await getCourseById(id);
  if (!course) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">编辑课程</h1>
      <CourseForm course={course} />
    </div>
  );
}
