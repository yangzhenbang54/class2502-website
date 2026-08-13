import { describe, expect, it } from "vitest";
import {
  hasSlotOverlap,
  parseCourseSlots,
  slotsOverlap,
} from "./course-schedule";

describe("course schedule", () => {
  it("parses valid new and legacy schedule shapes", () => {
    expect(
      parseCourseSlots([{ weekday: 1, startPeriod: 1, endPeriod: 2 }])
    ).toEqual([{ weekday: 1, startPeriod: 1, endPeriod: 2 }]);
    expect(
      parseCourseSlots({ day_of_week: 3, start_period: 5, end_period: 6 })
    ).toEqual([{ weekday: 3, startPeriod: 5, endPeriod: 6 }]);
  });

  it("drops malformed slots", () => {
    expect(
      parseCourseSlots([
        { weekday: 8, startPeriod: 1, endPeriod: 2 },
        { weekday: 2, startPeriod: 4, endPeriod: 3 },
      ])
    ).toEqual([]);
  });

  it("detects overlapping same-day slots including a shared boundary", () => {
    expect(
      slotsOverlap(
        { weekday: 1, startPeriod: 1, endPeriod: 2 },
        { weekday: 1, startPeriod: 2, endPeriod: 3 }
      )
    ).toBe(true);
    expect(
      hasSlotOverlap([
        { weekday: 1, startPeriod: 1, endPeriod: 2 },
        { weekday: 2, startPeriod: 1, endPeriod: 2 },
      ])
    ).toBe(false);
  });
});
