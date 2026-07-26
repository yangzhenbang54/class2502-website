import { z } from "zod";

export const FILE_CATEGORIES = ["form", "template", "reference", "other"] as const;

/** Banned extensions — executable/script files are never allowed */
const BANNED_EXTENSIONS = [
  "exe", "bat", "cmd", "com", "msi", "scr", "pif",
  "sh", "bash", "zsh", "csh", "fish",
  "js", "mjs", "cjs", "ts", "jsx", "tsx",
  "py", "rb", "php", "pl", "lua",
  "jar", "class",
  "htm", "html", "svg", "xhtml",
] as const;

/** Allowed MIME types */
const ALLOWED_MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "application/x-rar-compressed",
  "application/x-7z-compressed",
  "text/plain",
  "text/csv",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export function sanitizeFileName(name: string): string {
  return name
    .replace(/\.\./g, "")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, "_")
    .substring(0, 200);
}

/**
 * Generate an ASCII-only file extension for Storage object keys.
 * Strips non-ASCII characters and limits to 10 chars.
 */
export function safeStorageExtension(fileName: string): string {
  const raw = fileName.split(".").pop() ?? "bin";
  const ascii = raw.replace(/[^a-z0-9]/gi, "").toLowerCase();
  return ascii.slice(0, 10) || "bin";
}

export function isBannedExtension(name: string): boolean {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return BANNED_EXTENSIONS.includes(ext as typeof BANNED_EXTENSIONS[number]);
}

export function isAllowedMime(mime: string): boolean {
  return ALLOWED_MIMES.includes(mime as typeof ALLOWED_MIMES[number]);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UploadFileSchema = z.object({
  fileName: z.string().min(1).max(255).refine((n) => !isBannedExtension(n), "不支持该文件类型"),
  fileSize: z.number().int().min(1).max(MAX_FILE_SIZE, `文件不能超过${MAX_FILE_SIZE / 1024 / 1024}MB`),
  fileType: z.string().refine(isAllowedMime, "不支持的文件格式"),
  category: z.enum(FILE_CATEGORIES).optional().default("other"),
  folderPath: z.string().max(500).optional().default("/"),
});

export const FileQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
  q: z.string().max(100).optional(),
  type: z.string().max(50).optional(),
  folder: z.string().max(500).optional(),
});

export type UploadFileInput = z.infer<typeof UploadFileSchema>;
export type FileQueryInput = z.infer<typeof FileQuerySchema>;
