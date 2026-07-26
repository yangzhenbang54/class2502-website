/**
 * Activity datetime ↔ timestamptz conversion.
 *
 * HTML datetime-local inputs are timezone-naive. Per 04_Design_System.md,
 * the project business timezone is Asia/Shanghai (UTC+8).
 */

/** Convert a datetime-local string (YYYY-MM-DDTHH:mm) to an ISO timestamptz string in Asia/Shanghai. */
export function localToTimestamptz(local: string): string {
  return new Date(`${local}:00+08:00`).toISOString();
}

/** Convert an ISO timestamptz to a datetime-local value in Asia/Shanghai. */
export function timestamptzToLocal(iso: string): string {
  const d = new Date(iso);
  return new Date(d.getTime() + 8 * 3600000).toISOString().slice(0, 16);
}
