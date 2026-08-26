/**
 * Course schedule utilities.
 *
 * schedule JSONB is now an ARRAY of time slot objects:
 * [
 *   { weekday: 1, startPeriod: 1, endPeriod: 3 },
 *   { weekday: 3, startPeriod: 5, endPeriod: 6 }
 * ]
 *
 * Backward-compatible: old single-object format is converted on read.
 */

export interface TimeSlot {
  weekday: number;
  startPeriod: number;
  endPeriod: number;
  /** Optional teaching weeks (1-based). Omitted means every week. */
  weeks?: number[];
}

const DAY_LABELS: Record<number, string> = { 1: "周一", 2: "周二", 3: "周三", 4: "周四", 5: "周五", 6: "周六", 7: "周日" };

const PERIOD_TIMES: Record<number, string> = {
  1: "08:00-08:45", 2: "08:55-09:40", 3: "10:00-10:45", 4: "10:55-11:40",
  5: "14:00-14:45", 6: "14:55-15:40", 7: "16:00-16:45", 8: "16:55-17:40",
  9: "19:00-19:45", 10: "19:55-20:40", 11: "20:50-21:35", 12: "21:45-22:30", 13: "22:30-23:15",
};

/** Parse raw schedule JSONB → array of TimeSlot. Handles old single-object format. */
export function parseCourseSlots(raw: unknown): TimeSlot[] {
  if (!raw) return [];
  // New array format
  if (Array.isArray(raw)) {
    return (raw as Array<Record<string, unknown>>)
      .map((s) => {
        const w = typeof s["weekday"] === "number" ? s["weekday"] : undefined;
        const sp = typeof s["startPeriod"] === "number" ? s["startPeriod"] : undefined;
        const ep = typeof s["endPeriod"] === "number" ? s["endPeriod"] : undefined;
        if (w === undefined || sp === undefined || ep === undefined) return null;
        if (w < 1 || w > 7 || sp < 1 || sp > 13 || ep < 1 || ep > 13 || sp > ep) return null;
        const weeks = Array.isArray(s["weeks"])
          ? (s["weeks"] as unknown[]).filter((week): week is number => typeof week === "number" && Number.isInteger(week) && week > 0)
          : undefined;
        return { weekday: w, startPeriod: sp, endPeriod: ep, ...(weeks?.length ? { weeks } : {}) } as TimeSlot;
      })
      .filter((s): s is TimeSlot => s !== null);
  }
  // Old single-object format: { day_of_week, start_period, end_period }
  if (typeof raw === "object") {
    const s = raw as Record<string, unknown>;
    const w = typeof s["day_of_week"] === "number" ? s["day_of_week"] : undefined;
    const sp = typeof s["start_period"] === "number" ? s["start_period"] : undefined;
    const ep = typeof s["end_period"] === "number" ? s["end_period"] : undefined;
    if (w !== undefined && sp !== undefined && ep !== undefined && w >= 1 && w <= 7 && sp >= 1 && ep >= 1 && sp <= ep) {
      const weeks = Array.isArray(s["weeks"])
        ? (s["weeks"] as unknown[]).filter((week): week is number => typeof week === "number" && Number.isInteger(week) && week > 0)
        : undefined;
      return [{ weekday: w, startPeriod: sp, endPeriod: ep, ...(weeks?.length ? { weeks } : {}) }];
    }
  }
  return [];
}

/** Check if two slots overlap */
export function slotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  return a.weekday === b.weekday && a.startPeriod <= b.endPeriod && b.startPeriod <= a.endPeriod;
}

/** Check for internal overlaps within a slot array */
export function hasSlotOverlap(slots: TimeSlot[]): boolean {
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      if (slotsOverlap(slots[i]!, slots[j]!)) return true;
    }
  }
  return false;
}

export function getDayLabel(day: number): string { return DAY_LABELS[day] ?? `周${day}`; }

export function getPeriodLabel(start: number, end: number): string {
  const s = PERIOD_TIMES[start]?.split("-")[0] ?? `第${start}节`;
  const e = PERIOD_TIMES[end]?.split("-")[1] ?? `第${end}节`;
  return `${s}-${e}`;
}

export function getSlotLabel(slot: TimeSlot): string {
  return `${getDayLabel(slot.weekday)} 第${slot.startPeriod}～${slot.endPeriod}节`;
}

export function getTodayDayOfWeek(): number {
  const now = new Date();
  const cn = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Shanghai" }));
  const d = cn.getDay();
  return d === 0 ? 7 : d;
}

export function getWeekStart(offset = 0): Date {
  const now = new Date();
  const cn = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Shanghai" }));
  const day = cn.getDay();
  const monday = new Date(cn);
  monday.setDate(cn.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export const WEEKDAY_OPTIONS = [
  { value: "", label: "全部" }, { value: "1", label: "周一" }, { value: "2", label: "周二" },
  { value: "3", label: "周三" }, { value: "4", label: "周四" }, { value: "5", label: "周五" },
  { value: "6", label: "周六" }, { value: "7", label: "周日" },
] as const;

export const PERIOD_LABELS = Array.from({ length: 13 }, (_, i) => i + 1);

export const DAY_LABEL_LIST = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"] as const;
