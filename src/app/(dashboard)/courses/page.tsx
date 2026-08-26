import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseCourseSlots, getWeekStart, DAY_LABEL_LIST } from "@/lib/course-schedule";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, List, Plus } from "lucide-react";

interface Props { searchParams: Promise<{ week?: string }>; }

const TOTAL_PERIODS = 13;
const TOTAL_DAYS = 7;
const PERIOD_LABEL_COL = 1;
const FIRST_DAY_COL = 2;
const HEADER_ROW = 1;
const SEMESTER_START = new Date("2026-08-24T00:00:00+08:00");

const PERIOD_TIMES: Record<number, string> = {
  1: "8:20~9:00", 2: "9:05~9:45", 3: "10:00~10:40", 4: "10:45~11:25",
  5: "11:35~12:15", 6: "13:30~14:10", 7: "14:15~14:55", 8: "15:10~15:50",
  9: "15:55~16:35", 10: "16:45~17:25", 11: "18:30~19:10", 12: "19:20~20:00",
  13: "20:10~20:50",
};

export default async function TimetablePage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;
  const offset = Number(raw["week"] ?? "0");
  const weekStart = getWeekStart(offset);
  const semesterWeek = Math.floor((weekStart.getTime() - SEMESTER_START.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;

  const supabase = await createClient();
  const { data: courses } = await supabase.from("courses").select("id, name, teacher, classroom, color, schedule").is("deleted_at", null).order("name");
  const canCreate = user?.role === "class_committee" || user?.role === "admin";

  // Build course block map: weekday -> period -> course info
  // For grid rendering we only render at the startPeriod cell with gridRow span
  const courseBlocks: { weekday: number; startPeriod: number; endPeriod: number; id: string; name: string; teacher: string | null; classroom: string | null; color: string }[] = [];
  for (const c of (courses ?? [])) {
    const slots = parseCourseSlots(c.schedule);
    for (const s of slots) {
      if (s.weeks && !s.weeks.includes(semesterWeek)) continue;
      courseBlocks.push({
        weekday: s.weekday, startPeriod: s.startPeriod, endPeriod: s.endPeriod,
        id: c.id, name: c.name, teacher: c.teacher, classroom: c.classroom, color: c.color ?? "#3B82F6",
      });
    }
  }

  const dayDates = DAY_LABEL_LIST.map((_, i) => {
    const d = new Date(weekStart); d.setDate(weekStart.getDate() + i);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  });
  const today = new Date().getDay();
  const todayIdx = today === 0 ? 6 : today - 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">课程表</h1>
          <p className="text-sm text-muted-foreground">{weekStart.getFullYear()}年{weekStart.getMonth() + 1}月{weekStart.getDate()}日 起</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild><Link href={`/courses?week=${offset - 1}`}><ChevronLeft className="h-4 w-4" /></Link></Button>
          <Button variant="outline" size="sm" asChild><Link href="/courses">本周</Link></Button>
          <Button variant="outline" size="sm" asChild><Link href={`/courses?week=${offset + 1}`}><ChevronRight className="h-4 w-4" /></Link></Button>
          <Button variant="ghost" size="sm" asChild><Link href="/courses/list"><List className="mr-1 h-4 w-4" />列表视图</Link></Button>
          {canCreate && <Button size="sm" asChild><Link href="/courses/new"><Plus className="mr-1 h-4 w-4" />新建课程</Link></Button>}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-sm">
        {courses && courses.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <p className="text-lg font-medium text-muted-foreground">本学期暂未添加课程</p>
            {canCreate && <Button className="mt-4" asChild><Link href="/courses/new">新建课程</Link></Button>}
          </div>
        ) : (
          <div
            className="grid min-w-[840px]"
            style={{
              gridTemplateColumns: `72px repeat(${TOTAL_DAYS}, 1fr)`,
              gridTemplateRows: `auto repeat(${TOTAL_PERIODS}, minmax(42px, auto))`,
            }}
          >
            {/* ===== Header Row ===== */}
            {/* Corner cell: "节次/时间" */}
            <div
              className="sticky top-0 z-20 flex flex-col items-center justify-center border-b border-r border-border/45 bg-muted/80 px-1 py-1.5"
              style={{ gridColumn: `${PERIOD_LABEL_COL}`, gridRow: `${HEADER_ROW}` }}
            >
              <span className="text-[10px] font-medium text-muted-foreground">节次</span>
            </div>

            {/* Day headers: Mon-Sun */}
            {DAY_LABEL_LIST.map((label, i) => {
              const isToday = i === todayIdx && offset === 0;
              return (
                <div
                  key={label}
                  className={`sticky top-0 z-20 flex flex-col items-center justify-center border-b border-r border-border/45 py-1.5 ${isToday ? "bg-primary/15" : "bg-muted/80"}`}
                  style={{ gridColumn: `${FIRST_DAY_COL + i}`, gridRow: `${HEADER_ROW}` }}
                >
                  <span className={`text-xs font-semibold ${isToday ? "text-primary" : "text-foreground/80"}`}>{label}</span>
                  <span className={`text-[10px] ${isToday ? "text-primary/90" : "text-muted-foreground"}`}>{dayDates[i]}</span>
                </div>
              );
            })}

            {/* ===== Period rows with labels ===== */}
            {Array.from({ length: TOTAL_PERIODS }, (_, i) => {
              const period = i + 1;
              const time = PERIOD_TIMES[period] ?? "";
              const row = HEADER_ROW + 1 + i;
              const isBreakBoundary = period === 6 || period === 11;

              return (
                <div
                  key={`label-${period}`}
                  className={`flex flex-col items-center justify-center border-b border-r border-border/25 bg-muted/45 text-center ${isBreakBoundary ? "border-t-2 border-border/50" : ""}`}
                  style={{ gridColumn: `${PERIOD_LABEL_COL}`, gridRow: `${row}` }}
                >
                  <span className="text-[11px] font-semibold text-foreground/80">{period}</span>
                  <span className="text-[9px] leading-tight text-muted-foreground">{time.replace("~", " - ")}</span>
                </div>
              );
            })}

            {/* ===== Empty cells + course blocks ===== */}
            {/* Fill empty grid cells with invisible placeholders so auto-placement doesn't shift them */}
            {Array.from({ length: TOTAL_PERIODS }, (_, pi) => {
              const period = pi + 1;
              const row = HEADER_ROW + 1 + pi;
              return Array.from({ length: TOTAL_DAYS }, (_, di) => {
                const weekday = di + 1;
                const col = FIRST_DAY_COL + di;
                // Check if a course block starts here
                const block = courseBlocks.find(
                  (b) => b.weekday === weekday && b.startPeriod === period
                );
                if (block) {
                  const span = block.endPeriod - block.startPeriod + 1;
                  return (
                    <Link
                      key={`${weekday}-${period}`}
                      href={`/courses/${block.id}`}
                      className={`group relative z-10 border-b border-r border-border/25 p-1 transition-colors hover:z-20 ${period === 6 || period === 11 ? "border-t-2 border-border/50" : ""}`}
                      style={{
                        gridColumn: `${col}`,
                        gridRow: `${row} / span ${span}`,
                      }}
                    >
                      <div
                        className="flex h-full min-h-0 flex-col rounded-md p-2 text-[11px] leading-tight shadow-[0_6px_14px_rgba(0,0,0,0.18)] transition-colors group-hover:brightness-110"
                        style={{
                          backgroundColor: `${block.color}42`,
                          borderLeft: `3px solid ${block.color}`,
                        }}
                      >
                        <span className="truncate font-semibold text-white" style={{ color: "#F8FAFC" }}>{block.name}</span>
                        {block.teacher && <span className="mt-1 truncate text-[10px] text-white/80" style={{ color: "rgba(248,250,252,0.82)" }}>{block.teacher}</span>}
                        {block.classroom && <span className="truncate text-[10px] text-white/65" style={{ color: "rgba(248,250,252,0.68)" }}>{block.classroom}</span>}
                      </div>
                    </Link>
                  );
                }
                // Check if this cell is covered by a course block that started earlier
                const covered = courseBlocks.some(
                  (b) => b.weekday === weekday && b.startPeriod < period && period <= b.endPeriod
                );
                if (covered) return null; // Don't render empty cells that are spanned by course blocks
                // Empty cell
                return (
                  <div
                    key={`${weekday}-${period}`}
                    className={`border-b border-r border-border/35 ${period === 6 || period === 11 ? "border-t-2 border-border/70" : ""}`}
                    style={{ gridColumn: `${col}`, gridRow: `${row}` }}
                  />
                );
              });
            })}
          </div>
        )}
      </div>
    </div>
  );
}
