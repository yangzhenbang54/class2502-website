/**
 * API-level type definitions.
 *
 * These types represent the shapes used by Server Actions, auth helpers,
 * and components. They are distinct from raw database row types.
 */

// ============ Auth ============

export interface CurrentUser {
  id: string;
  studentId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "student" | "class_committee" | "admin";
  roleName: string;
  permissionLevel: number;
  profile: ProfileData | null;
}

export interface ProfileData {
  id: string;
  student_id: string;
  nickname: string | null;
  bio: string | null;
  phone: string | null;
  birthday: string | null;
  hometown: string | null;
  hobbies: string[] | null;
  social_links: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// ============ Generic Action Result ============

export type ErrorCode =
  | "AUTH_REQUIRED"
  | "AUTH_INVALID_CREDENTIALS"
  | "AUTH_USER_NOT_FOUND"
  | "AUTH_USER_INACTIVE"
  | "AUTH_SAME_PASSWORD"
  | "AUTH_TOO_MANY_REQUESTS"
  | "PERMISSION_DENIED"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "DATABASE_ERROR"
  | "STORAGE_ERROR"
  | "ACTIVITY_NOT_OPEN"
  | "ALREADY_REGISTERED"
  | "ACTIVITY_FULL"
  | "FILE_TOO_LARGE"
  | "FILE_TYPE_NOT_ALLOWED";

export interface ApiError {
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: ApiError };

// ============ Pagination ============

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
