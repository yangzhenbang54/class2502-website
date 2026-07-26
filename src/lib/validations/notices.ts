import { z } from "zod";

export const NOTICE_CATEGORIES = ["general", "urgent", "activity", "academic", "other"] as const;

export const CreateNoticeSchema = z.object({
  title: z.string().min(1, "请输入标题").max(255, "标题不超过255字"),
  content: z.string().min(1, "请输入内容"),
  summary: z.string().max(500, "摘要不超过500字").optional().or(z.literal("")),
  category: z.enum(NOTICE_CATEGORIES, { message: "请选择有效的分类" }),
  isPinned: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(false),
});

export const UpdateNoticeSchema = z.object({
  id: z.string().uuid("无效的通知ID"),
  title: z.string().min(1, "请输入标题").max(255, "标题不超过255字").optional(),
  content: z.string().min(1, "请输入内容").optional(),
  summary: z.string().max(500).optional().or(z.literal("")),
  category: z.enum(NOTICE_CATEGORIES).optional(),
  isPinned: z.boolean().optional(),
  isPublished: z.boolean().optional(),
}).refine(
  (data) => {
    // At least one field besides id must be provided
    const { id: _id, ...fields } = data;
    return Object.values(fields).some((v) => v !== undefined);
  },
  { message: "至少需要修改一个字段" }
);

export const NoticeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
  category: z.enum(NOTICE_CATEGORIES).optional(),
  q: z.string().max(100).optional(),
});

export type CreateNoticeInput = z.infer<typeof CreateNoticeSchema>;
export type UpdateNoticeInput = z.infer<typeof UpdateNoticeSchema>;
export type NoticeQueryInput = z.infer<typeof NoticeQuerySchema>;
