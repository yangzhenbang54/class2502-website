import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, FileText, Download } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCourseById } from "@/lib/queries/courses";
import { parseCourseSchedule, getDayLabel, getTimeRange } from "@/lib/course-schedule";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CourseDeleteButton } from "@/components/features/courses/course-delete-button";

interface Props { params: Promise<{ id: string }>; }

export default async function CourseDetailPage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;
  const course = await getCourseById(id);
  if (!course) notFound();

  const schedule = parseCourseSchedule(course.schedule);
  const canEdit = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/courses" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />返回课程列表
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: course.color ?? "#3B82F6" }} />
              <CardTitle className="text-xl">{course.name}</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              {course.course_type && <Badge variant="default">{course.course_type}</Badge>}
              {course.credits && <span className="text-sm text-muted-foreground">{course.credits} 学分</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {course.teacher && <span>授课教师：{course.teacher}</span>}
            {course.classroom && <span>教室：{course.classroom}</span>}
            {course.code && <span>编号：{course.code}</span>}
            <span>学期：{course.semester}</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {schedule && (
            <div>
              <h3 className="mb-2 text-sm font-medium">上课时间</h3>
              <div className="inline-flex items-center gap-2 rounded-xl bg-zinc-50 px-4 py-2 text-sm">
                <span className="font-medium">{getDayLabel(schedule)}</span>
                <span className="text-muted-foreground">{getTimeRange(schedule)}</span>
                <span className="text-xs text-muted-foreground">第{schedule.startPeriod}-{schedule.endPeriod}节</span>
              </div>
            </div>
          )}

          {course.description && (
            <div>
              <h3 className="mb-2 text-sm font-medium">课程简介</h3>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{course.description}</p>
            </div>
          )}

          {course.files.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium">课件资料 ({course.files.length})</h3>
              <div className="space-y-2">
                {course.files.map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-2.5 text-sm">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                      <span>{f.name}</span>
                      {f.file_size && <span className="text-xs text-muted-foreground">({(f.file_size / 1024).toFixed(1)} KB)</span>}
                    </div>
                    {f.file_url && (
                      <a href={f.file_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        <Download className="h-4 w-4" strokeWidth={1.5} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {canEdit && (
            <div className="flex gap-3 border-t border-zinc-100 pt-6">
              <Button variant="outline" asChild>
                <Link href={`/courses/${course.id}/edit`}><Pencil className="mr-1.5 h-4 w-4" strokeWidth={1.5} />编辑</Link>
              </Button>
              <CourseDeleteButton courseId={course.id} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
