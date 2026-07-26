import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseCourseSlots, getWeekStart, DAY_LABEL_LIST, PERIOD_LABELS } from "@/lib/course-schedule";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, List, Plus } from "lucide-react";

interface Props { searchParams: Promise<{ week?: string }>; }

export default async function TimetablePage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;
  const offset = Number(raw["week"] ?? "0");
  const weekStart = getWeekStart(offset);

  const supabase = await createClient();
  const { data: courses } = await supabase.from("courses").select("id, name, teacher, classroom, color, schedule").is("deleted_at", null).order("name");
  const canCreate = user?.role === "class_committee" || user?.role === "admin";

  // Build a map: weekday → period → { id, name, teacher, classroom, color }
  const grid: Record<number, Record<number, { id: string; name: string; teacher: string | null; classroom: string | null; color: string }>> = {};
  for (let d = 1; d <= 7; d++) { grid[d] = {}; for (let p = 1; p <= 13; p++) grid[d]![p] = null as unknown as never; }

  for (const c of (courses ?? [])) {
    const slots = parseCourseSlots(c.schedule);
    for (const s of slots) {
      if (!grid[s.weekday]) continue;
      for (let p = s.startPeriod; p <= s.endPeriod; p++) {
        grid[s.weekday]![p] = { id: c.id, name: c.name, teacher: c.teacher, classroom: c.classroom, color: c.color ?? "#3B82F6" };
      }
    }
  }

  // Date labels for this week
  const dayDates = DAY_LABEL_LIST.map((_, i) => {
    const d = new Date(weekStart); d.setDate(weekStart.getDate() + i);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  });

  const today = new Date().getDay();
  const todayIdx = today === 0 ? 6 : today - 1;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">课程表</h1>
          <p className="text-sm text-muted-foreground">
            {weekStart.getFullYear()}年{weekStart.getMonth() + 1}月{weekStart.getDate()}日 起
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild><Link href={`/courses?week=${offset - 1}`}><ChevronLeft className="h-4 w-4" /></Link></Button>
          <Button variant="outline" size="sm" asChild><Link href="/courses">本周</Link></Button>
          <Button variant="outline" size="sm" asChild><Link href={`/courses?week=${offset + 1}`}><ChevronRight className="h-4 w-4" /></Link></Button>
          <Button variant="ghost" size="sm" asChild><Link href="/courses/list"><List className="mr-1 h-4 w-4" />列表视图</Link></Button>
          {canCreate && <Button size="sm" asChild><Link href="/courses/new"><Plus className="mr-1 h-4 w-4" />新建课程</Link></Button>}
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-200/60 bg-white shadow-sm">
        {courses && courses.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <p className="text-lg font-medium text-zinc-500">本学期暂未添加课程</p>
            {canCreate && <Button className="mt-4" asChild><Link href="/courses/new">新建课程</Link></Button>}
          </div>
        ) : (
          <div className="grid min-w-[700px]" style={{ gridTemplateColumns: "48px repeat(7, 1fr)" }}>
            {/* Header row */}
            <div className="sticky top-0 z-10 border-b border-r border-zinc-100 bg-zinc-50 px-1 py-2 text-center text-[11px] font-medium text-zinc-500">节次</div>
            {DAY_LABEL_LIST.map((label, i) => (
              <div key={label} className={`sticky top-0 z-10 border-b border-r border-zinc-100 bg-zinc-50 py-2 text-center text-xs font-medium ${i === todayIdx && offset === 0 ? "text-primary" : "text-zinc-600"}`}>
                <div>{label}</div>
                <div className="text-[10px] font-normal text-zinc-400">{dayDates[i]}</div>
              </div>
            ))}

            {/* Body */}
            {PERIOD_LABELS.map((period) => (
              <>
                <div key={`p-${period}`} className="border-b border-r border-zinc-50 bg-zinc-50/50 px-1 py-1.5 text-center text-[10px] text-zinc-400">{period}</div>
                {DAY_LABEL_LIST.map((_, dayIdx) => {
                  const d = dayIdx + 1;
                  const cell = grid[d]?.[period];
                  if (!cell?.id) return <div key={`${d}-${period}`} className="border-b border-r border-zinc-50" />;

                  // Only render on first row of a course block
                  const slots = parseCourseSlots(courses?.find((c) => c.id === cell.id)?.schedule ?? null);
                  const slot = slots.find((s) => s.weekday === d && period >= s.startPeriod && period <= s.endPeriod);
                  if (!slot || period !== slot.startPeriod) return <div key={`${d}-${period}`} className="border-b border-r border-zinc-50" />;

                  const span = slot.endPeriod - slot.startPeriod + 1;
                  return (
                    <Link key={`${d}-${period}`} href={`/courses/${cell.id}`} className="group relative border-b border-r border-zinc-50 p-1" style={{ gridRow: `span ${span}` }}>
                      <div className="flex h-full flex-col rounded-lg p-1.5 text-[11px] leading-tight" style={{ backgroundColor: `${cell.color}18`, borderLeft: `3px solid ${cell.color}` }}>
                        <span className="font-medium text-zinc-800 line-clamp-2">{cell.name}</span>
                        {cell.classroom && <span className="mt-0.5 text-[10px] text-zinc-500">{cell.classroom}</span>}
                        {cell.teacher && <span className="text-[10px] text-zinc-400">{cell.teacher}</span>}
                      </div>
                    </Link>
                  );
                })}
              </>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
