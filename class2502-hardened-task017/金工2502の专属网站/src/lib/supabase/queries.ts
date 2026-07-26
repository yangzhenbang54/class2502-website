/**
 * Common query helpers.
 *
 * Centralizes patterns like soft-delete filtering so developers
 * don't have to remember to add .filter('deleted_at', 'is', null) everywhere.
 *
 * Per 02_Database.md Section 4.3 and 02_Database_Review.md Issue #4:
 * Soft-delete filtering is done at the application layer (NOT in RLS),
 * so admins can still access deleted records in the recycle bin.
 */

/**
 * Tables that support soft-delete (have a `deleted_at` column).
 */
export const SOFT_DELETE_TABLES = [
  "courses",
  "course_files",
  "notices",
  "resources",
  "activities",
  "albums",
  "files",
] as const;

export type SoftDeleteTable = (typeof SOFT_DELETE_TABLES)[number];

/**
 * Returns true if the given table supports soft-delete filtering.
 */
export function supportsSoftDelete(table: string): table is SoftDeleteTable {
  return SOFT_DELETE_TABLES.includes(table as SoftDeleteTable);
}
