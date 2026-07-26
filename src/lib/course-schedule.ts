/**
 * Course schedule utilities.
 *
 * Single source of truth for schedule JSONB parsing, week-day mapping,
 * and time formatting. Used by both Dashboard and Course Center.
 *
 * Schedule JSONB shape (per 02_Database.md Section 2.4):
 * {
 *   day_of_week: number,   // 1=Mon, 2=Tue, ..., 7=Sun
 *   start_period: number,  // 1-12
 *   end_period: number,    // 1-12 (>= start_period)
 *   weeks: number[]        // e.g. [1,2,3,...,16]
 * }
 */

export interface CourseSchedule {
  dayOfWeek: number;
  startPeriod: number;
  endPeriod: number;
  weeks: number[];
}

/** Week-day labels (index 0 = placeholder, 1 = Monday) */
const DAY_LABELS: Record<number, string> = {
  1: "周一",
  2: "周二",
  3: "周三",
  4: "周四",
  5: "周五",
  6: "周六",
  7: "周日",
};

/** Period labels: index → time range */
const PERIOD_TIMES: Record<number, string> = {
  1: "08:00-08:45",
  2: "08:55-09:40",
  3: "10:00-10:45",
  4: "10:55-11:40",
  5: "14:00-14:45",
  6: "14:55-15:40",
  7: "16:00-16:45",
  8: "16:55-17:40",
  9: "19:00-19:45",
  10: "19:55-20:40",
  11: "20:50-21:35",
  12: "21:45-22:30",
};

/**
 * Parse a raw schedule JSONB value into a typed CourseSchedule.
 * Returns null if the data is missing or malformed.
 */
export function parseCourseSchedule(raw: unknown): CourseSchedule | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;

  const dayOfWeek = typeof s["day_of_week"] === "number" ? s["day_of_week"] : undefined;
  const startPeriod = typeof s["start_period"] === "number" ? s["start_period"] : undefined;
  const endPeriod = typeof s["end_period"] === "number" ? s["end_period"] : undefined;
  const weeks = Array.isArray(s["weeks"]) ? (s["weeks"] as number[]).filter((w) => typeof w === "number") : undefined;

  if (dayOfWeek === undefined || startPeriod === undefined || endPeriod === undefined || !weeks) {
    return null;
  }

  return { dayOfWeek, startPeriod, endPeriod, weeks };
}

/** Get the weekday label for a schedule. */
export function getDayLabel(schedule: CourseSchedule): string {
  return DAY_LABELS[schedule.dayOfWeek] ?? `周${schedule.dayOfWeek}`;
}

/** Get human-readable time range for a schedule. */
export function getTimeRange(schedule: CourseSchedule): string {
  const start = PERIOD_TIMES[schedule.startPeriod]?.split("-")[0] ?? `第${schedule.startPeriod}节`;
  const end = PERIOD_TIMES[schedule.endPeriod]?.split("-")[1] ?? `第${schedule.endPeriod}节`;
  return `${start}-${end}`;
}

/** Get the current day-of-week (1=Mon, ..., 7=Sun) in the project timezone (Asia/Shanghai). */
export function getTodayDayOfWeek(): number {
  const now = new Date();
  // Use Asia/Shanghai timezone (UTC+8) for Chinese university context
  const cnTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Shanghai" }));
  const day = cnTime.getDay(); // 0=Sun → 7, 1=Mon→1
  return day === 0 ? 7 : day;
}

/** Week-day filter options for course list. */
export const WEEKDAY_OPTIONS = [
  { value: "", label: "全部" },
  { value: "1", label: "周一" },
  { value: "2", label: "周二" },
  { value: "3", label: "周三" },
  { value: "4", label: "周四" },
  { value: "5", label: "周五" },
  { value: "6", label: "周六" },
  { value: "7", label: "周日" },
] as const;

export const SCHEDULE_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
