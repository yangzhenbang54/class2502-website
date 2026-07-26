"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createCourse, updateCourse } from "@/lib/actions/courses";
import type { ActionResult } from "@/types/api";
import type { CourseListItem } from "@/lib/queries/courses";

interface CourseFormProps {
  course?: CourseListItem;
}

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#84CC16"];

export function CourseForm({ course }: CourseFormProps) {
  const isEdit = !!course;
  const action = isEdit ? updateCourse : createCourse;
  const [state, formAction, isPending] = useActionState<
    ActionResult<{ id?: string }>,
    FormData
  >(action as never, null as unknown as ActionResult<{ id?: string }>);

  if (!isEdit && state?.success && state.data?.id) {
    window.location.href = `/courses/${state.data.id}`;
    return null;
  }

  const schedule = course?.schedule as Record<string, unknown> | null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEdit ? "编辑课程" : "新建课程"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          {isEdit && <input type="hidden" name="id" value={course.id} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">课程名称 *</label>
              <Input name="name" defaultValue={course?.name ?? ""} placeholder="如：高等数学" maxLength={200} disabled={isPending} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">课程编号</label>
              <Input name="code" defaultValue={course?.code ?? ""} placeholder="如：MATH201" maxLength={50} disabled={isPending} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">学期 *</label>
              <Input name="semester" defaultValue={course?.semester ?? ""} placeholder="如：2025-2026-1" disabled={isPending} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">授课教师</label>
              <Input name="teacher" defaultValue={course?.teacher ?? ""} placeholder="教师姓名" maxLength={100} disabled={isPending} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">教室</label>
              <Input name="classroom" defaultValue={course?.classroom ?? ""} placeholder="如：教学楼A201" maxLength={100} disabled={isPending} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">学分</label>
              <Input name="credits" type="number" min={0} max={20} step={0.5} defaultValue={course?.credits?.toString() ?? ""} placeholder="如：4.0" disabled={isPending} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">课程类型</label>
              <select name="courseType" defaultValue={course?.course_type ?? "必修"} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm shadow-sm" disabled={isPending}>
                <option value="必修">必修</option>
                <option value="选修">选修</option>
                <option value="通识">通识</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">课程描述</label>
            <textarea name="description" defaultValue={course?.description ?? ""} rows={3} className="flex min-h-[80px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm shadow-sm placeholder:text-muted-foreground" placeholder="课程简介" disabled={isPending} />
          </div>

          <fieldset className="rounded-2xl border border-zinc-200 p-4">
            <legend className="px-2 text-sm font-medium">上课时间</legend>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">星期</label>
                <select name="scheduleDayOfWeek" defaultValue={schedule?.["day_of_week"]?.toString() ?? ""} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm shadow-sm" disabled={isPending}>
                  <option value="">未设置</option>
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>周{d === 7 ? "日" : d}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">开始节次</label>
                <select name="scheduleStartPeriod" defaultValue={schedule?.["start_period"]?.toString() ?? ""} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm shadow-sm" disabled={isPending}>
                  <option value="">未设置</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((p) => (
                    <option key={p} value={p}>第{p}节</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">结束节次</label>
                <select name="scheduleEndPeriod" defaultValue={schedule?.["end_period"]?.toString() ?? ""} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm shadow-sm" disabled={isPending}>
                  <option value="">未设置</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((p) => (
                    <option key={p} value={p}>第{p}节</option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">课程颜色</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <label key={c} className="flex items-center gap-1.5">
                  <input type="radio" name="color" value={c} defaultChecked={(course?.color ?? "#3B82F6") === c} className="h-4 w-4" disabled={isPending} />
                  <span className="h-5 w-5 rounded-full border border-zinc-300" style={{ backgroundColor: c }} />
                </label>
              ))}
            </div>
          </div>

          {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
          {state?.success && isEdit && <p className="text-sm text-green-700">保存成功</p>}

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={isPending}>{isPending ? "保存中..." : isEdit ? "保存修改" : "创建课程"}</Button>
            <Button type="button" variant="ghost" onClick={() => window.history.back()} disabled={isPending}>取消</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
