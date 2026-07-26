// Auth
export const AUTH_DOMAIN =
  process.env["NEXT_PUBLIC_AUTH_DOMAIN"] ?? "@class2502.njue.edu.cn";

// File upload limits
export const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2MB
export const MAX_PHOTO_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_COVER_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

// Pagination
export const DEFAULT_PAGE_SIZE = 10;

// Site
export const SITE_NAME = "Class2502";
export const SITE_DESCRIPTION = "南京财经大学梅西学院金融工程2502班数字班级平台";
