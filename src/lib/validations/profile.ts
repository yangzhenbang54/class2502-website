import { z } from "zod";

export const MemberQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
  q: z.string().max(100).optional(),
  role: z.enum(["student", "class_committee", "admin"]).optional(),
});

export const UpdateProfileSchema = z.object({
  nickname: z.string().max(100).optional().or(z.literal("")),
  bio: z.string().max(500).optional().or(z.literal("")),
  phone: z.string().max(20).optional().or(z.literal("")),
  hometown: z.string().max(100).optional().or(z.literal("")),
  hobbies: z.string().optional().or(z.literal("")),
}).refine((d) => Object.values(d).some((v) => v !== undefined && v !== ""), { message: "至少修改一个字段" });

export type MemberQueryInput = z.infer<typeof MemberQuerySchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
