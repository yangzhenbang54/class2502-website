import { getCurrentUser } from "@/lib/auth";
import { CourseForm } from "@/components/features/courses/course-form";
import { Card, CardContent } from "@/components/ui/card";

export default async function NewCoursePage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "class_committee" && user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">新建课程</h1>
        <Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">仅班委和管理员可以创建课程</p></CardContent></Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">新建课程</h1>
      <CourseForm />
    </div>
  );
}
