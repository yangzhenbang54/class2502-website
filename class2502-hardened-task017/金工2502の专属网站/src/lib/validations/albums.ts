import { z } from "zod";

export const CreateAlbumSchema = z.object({
  title: z.string().min(1, "请输入相册名称").max(255),
  description: z.string().optional().or(z.literal("")),
  activityId: z.string().uuid().optional().or(z.literal("")),
  isPublished: z.boolean().optional().default(true),
});

export const UpdateAlbumSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional().or(z.literal("")),
  activityId: z.string().uuid().optional().or(z.literal("")),
  isPublished: z.boolean().optional(),
}).refine((d) => {
  const { id: _, ...rest } = d;
  return Object.values(rest).some((v) => v !== undefined && v !== "");
}, { message: "至少需要修改一个字段" });

export type AlbumQueryInput = z.infer<typeof AlbumQuerySchema>;
export type PhotoQueryInput = z.infer<typeof PhotoQuerySchema>;

export const AlbumQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(12),
  q: z.string().max(100).optional(),
  activityId: z.string().uuid().optional(),
});

export const PhotoQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
});
