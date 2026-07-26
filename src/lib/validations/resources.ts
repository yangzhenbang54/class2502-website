import { z } from "zod";

export const RESOURCE_CATEGORIES = ["exam", "note", "reference", "exercise", "other"] as const;

export const CreateResourceSchema = z.object({
  title: z.string().min(1, "请输入资源标题").max(255),
  description: z.string().optional().or(z.literal("")),
  category: z.enum(RESOURCE_CATEGORIES, { message: "请选择有效分类" }).optional().default("other"),
  tags: z.string().optional().or(z.literal("")),
  fileUrl: z.string().optional().or(z.literal("")),
  fileType: z.string().max(50).optional().or(z.literal("")),
  fileSize: z.coerce.number().int().min(0).optional(),
  externalUrl: z.string().url("请输入有效链接").optional().or(z.literal("")),
});

export const UpdateResourceSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional().or(z.literal("")),
  category: z.enum(RESOURCE_CATEGORIES).optional(),
  tags: z.string().optional().or(z.literal("")),
  fileUrl: z.string().optional().or(z.literal("")),
  fileType: z.string().max(50).optional().or(z.literal("")),
  fileSize: z.coerce.number().int().min(0).optional(),
  externalUrl: z.string().url("请输入有效链接").optional().or(z.literal("")),
}).refine((d) => {
  const { id: _, ...rest } = d;
  return Object.values(rest).some((v) => v !== undefined && v !== "");
}, { message: "至少需要修改一个字段" });

export const ResourceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
  q: z.string().max(100).optional(),
  category: z.enum(RESOURCE_CATEGORIES).optional(),
  tag: z.string().max(50).optional(),
  sort: z.enum(["created_at", "download_count"]).optional().default("created_at"),
});

export type ResourceQueryInput = z.infer<typeof ResourceQuerySchema>;
export type CreateResourceInput = z.infer<typeof CreateResourceSchema>;
