import { z } from "zod";

export const ACTIVITY_STATUSES = ["draft", "open", "ongoing", "ended", "cancelled"] as const;

export const CreateActivitySchema = z.object({
  title: z.string().min(1, "请输入活动标题").max(255),
  description: z.string().optional().or(z.literal("")),
  location: z.string().max(255).optional().or(z.literal("")),
  startTime: z.string().min(1, "请选择开始时间"),
  endTime: z.string().optional().or(z.literal("")),
  maxParticipants: z.coerce.number().int().positive("人数必须为正整数").optional(),
  status: z.enum(ACTIVITY_STATUSES).optional().default("draft"),
}).refine((d) => {
  if (d.endTime && d.startTime && new Date(d.endTime) <= new Date(d.startTime)) return false;
  return true;
}, { message: "结束时间必须晚于开始时间", path: ["endTime"] });

export const UpdateActivitySchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional().or(z.literal("")),
  location: z.string().max(255).optional().or(z.literal("")),
  startTime: z.string().optional(),
  endTime: z.string().optional().or(z.literal("")),
  maxParticipants: z.coerce.number().int().positive().optional(),
  status: z.enum(ACTIVITY_STATUSES).optional(),
}).refine((d) => {
  const { id: _, ...rest } = d;
  return Object.values(rest).some((v) => v !== undefined && v !== "");
}, { message: "至少需要修改一个字段" });

export const ActivityQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
  q: z.string().max(100).optional(),
  status: z.enum(ACTIVITY_STATUSES).optional(),
});

export type CreateActivityInput = z.infer<typeof CreateActivitySchema>;
export type UpdateActivityInput = z.infer<typeof UpdateActivitySchema>;
export type ActivityQueryInput = z.infer<typeof ActivityQuerySchema>;
