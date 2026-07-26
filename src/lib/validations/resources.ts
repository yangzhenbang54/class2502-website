import { z } from "zod";

export const RESOURCE_CATEGORIES = ["exam", "note", "reference", "exercise", "other"] as const;

const ExternalUrlSchema = z
  .string()
  .url("请输入有效链接")
  .refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  }, "链接只允许使用 http 或 https");

const ResourceFieldsSchema = z.object({
  title: z.string().min(1, "请输入资源标题").max(255),
  description: z.string().optional().or(z.literal("")),
  category: z.enum(RESOURCE_CATEGORIES, { message: "请选择有效分类" }).optional().default("other"),
  tags: z.string().optional().or(z.literal("")),
  fileId: z.string().uuid("请选择有效文件").optional().or(z.literal("")),
  externalUrl: ExternalUrlSchema.optional().or(z.literal("")),
});

export const CreateResourceSchema = ResourceFieldsSchema.refine(
  (data) => !(data.fileId && data.externalUrl),
  { message: "文件和外部链接只能选择一种" }
);

export const UpdateResourceSchema = ResourceFieldsSchema.partial()
  .extend({ id: z.string().uuid() })
  .refine((data) => !(data.fileId && data.externalUrl), {
    message: "文件和外部链接只能选择一种",
  })
  .refine((d) => {
  const { id: _, ...rest } = d;
  return Object.values(rest).some((v) => v !== undefined);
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
