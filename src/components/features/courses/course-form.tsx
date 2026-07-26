"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createCourse, updateCourse } from "@/lib/actions/courses";
import { parseCourseSlots } from "@/lib/course-schedule";
import type { ActionResult } from "@/types/api";
import type { CourseListItem } from "@/lib/queries/courses";
import { Plus, Trash2 } from "lucide-react";

interface CourseFormProps { course?: CourseListItem; }

const COLORS = ["#3B82F6","#10B981","#F59E0B","#EF4444","#8B5CF6","#EC4899","#06B6D4","#84CC16"];
const DAYS = [1,2,3,4,5,6,7] as const;
const PERIODS = Array.from({length:13},(_,i)=>i+1);
const DAY_LABELS = ["周一","周二","周三","周四","周五","周六","周日"];

interface SlotRow { weekday: number; startPeriod: number; endPeriod: number; }

export function CourseForm({ course }: CourseFormProps) {
  const isEdit = !!course;
  const action = isEdit ? updateCourse : createCourse;
  const [state, formAction, pending] = useActionState<ActionResult<{ id?: string }>, FormData>(action as never, null as unknown as ActionResult<{ id?: string }>);
  const existingSlots = parseCourseSlots(course?.schedule ?? null);
  const [slots, setSlots] = useState<SlotRow[]>(existingSlots.length > 0 ? existingSlots : [{ weekday: 1, startPeriod: 1, endPeriod: 2 }]);

  if (!isEdit && state?.success && state.data?.id) { window.location.href = `/courses/list`; return null; }

  const addSlot = () => setSlots([...slots, { weekday: 1, startPeriod: 1, endPeriod: 2 }]);
  const removeSlot = (i: number) => { if (slots.length > 1) setSlots(slots.filter((_, j) => j !== i)); };
  const updateSlot = (i: number, f: Partial<SlotRow>) => {
    setSlots(slots.map((s, j) => (j === i ? { ...s, ...f } : s)));
  };

  return (
    <Card>
      <CardHeader><CardTitle>{isEdit ? "编辑课程" : "新建课程"}</CardTitle></CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          {isEdit && <input type="hidden" name="id" value={course.id} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">课程名称 *</label><Input name="name" defaultValue={course?.name ?? ""} maxLength={200} disabled={pending} required /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">课程编号</label><Input name="code" defaultValue={course?.code ?? ""} maxLength={50} disabled={pending} /></div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">学期 *</label><Input name="semester" defaultValue={course?.semester ?? ""} disabled={pending} required /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">授课教师</label><Input name="teacher" defaultValue={course?.teacher ?? ""} maxLength={100} disabled={pending} /></div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">教室</label><Input name="classroom" defaultValue={course?.classroom ?? ""} maxLength={100} disabled={pending} /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">学分</label><Input name="credits" type="number" min={0} max={20} step={0.5} defaultValue={course?.credits?.toString() ?? ""} disabled={pending} /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">课程类型</label>
              <select name="courseType" defaultValue={course?.course_type ?? "必修"} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm" disabled={pending}>
                <option value="必修">必修</option><option value="选修">选修</option><option value="通识">通识</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">课程描述</label><textarea name="description" defaultValue={course?.description ?? ""} rows={2} className="min-h-[60px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm" disabled={pending} /></div>

          {/* Multi-slot time picker */}
          <fieldset className="rounded-2xl border border-zinc-200 p-4">
            <div className="mb-3 flex items-center justify-between">
              <legend className="text-sm font-medium">上课时间</legend>
              <Button type="button" variant="outline" size="sm" onClick={addSlot} disabled={pending}><Plus className="mr-1 h-3.5 w-3.5" />增加上课时间</Button>
            </div>
            <div className="space-y-2">
              {slots.map((s, i) => (
                <div key={i} className="flex items-center gap-2 rounded-xl bg-zinc-50 p-2">
                  <input type="hidden" name={`slot_${i}_weekday`} value={s.weekday} />
                  <input type="hidden" name={`slot_${i}_startPeriod`} value={s.startPeriod} />
                  <input type="hidden" name={`slot_${i}_endPeriod`} value={s.endPeriod} />
                  <select value={s.weekday} onChange={(e) => updateSlot(i, { weekday: Number(e.target.value) })} className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs" disabled={pending}>
                    {DAYS.map((d) => <option key={d} value={d}>{DAY_LABELS[d-1]}</option>)}
                  </select>
                  <span className="text-xs text-zinc-400">第</span>
                  <select value={s.startPeriod} onChange={(e) => updateSlot(i, { startPeriod: Number(e.target.value) })} className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs" disabled={pending}>
                    {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <span className="text-xs text-zinc-400">至</span>
                  <select value={s.endPeriod} onChange={(e) => updateSlot(i, { endPeriod: Number(e.target.value) })} className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs" disabled={pending}>
                    {PERIODS.filter((p) => p >= s.startPeriod).map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <span className="text-xs text-zinc-400">节</span>
                  <Button type="button" variant="ghost" size="icon" className="ml-auto h-8 w-8 text-zinc-400 hover:text-destructive" onClick={() => removeSlot(i)} disabled={pending || slots.length <= 1}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">课程颜色</label>
            <div className="flex flex-wrap gap-2">{COLORS.map((c) => <label key={c} className="flex items-center gap-1.5"><input type="radio" name="color" value={c} defaultChecked={(course?.color ?? "#3B82F6") === c} className="h-4 w-4" disabled={pending} /><span className="h-5 w-5 rounded-full border border-zinc-300" style={{ backgroundColor: c }} /></label>)}</div>
          </div>

          {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
          {state?.success && isEdit && <p className="text-sm text-green-700">保存成功</p>}
          <div className="flex gap-3"><Button type="submit" disabled={pending}>{pending ? "保存中..." : isEdit ? "保存修改" : "创建课程"}</Button><Button type="button" variant="ghost" onClick={() => window.history.back()} disabled={pending}>取消</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
