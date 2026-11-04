import { describe, expect, it } from "vitest";
import { localToTimestamptz, timestamptzToLocal } from "./activity-timezone";

describe("activity timezone", () => {
  it("converts a Shanghai datetime-local value to UTC and back", () => {
    const iso = localToTimestamptz("2026-08-13T09:30");

    expect(iso).toBe("2026-08-13T01:30:00.000Z");
    expect(timestamptzToLocal(iso)).toBe("2026-08-13T09:30");
  });
});
