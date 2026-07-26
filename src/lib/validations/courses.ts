import { z } from "zod";

export const COURSE_TYPES = ["必修", "选修", "通识"] as const;

export const CreateCourseSchema = z.object({
  name: z.string().min(1, "请输入课程名称").max(200, "课程名称不超过200字"),
  code: z.string().max(50).optional().or(z.literal("")),
  semester: z.string().min(1, "请输入学期"),
  teacher: z.string().max(100).optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  classroom: z.string().max(100).optional().or(z.literal("")),
  credits: z.coerce.number().min(0).max(20).optional(),
  courseType: z.enum(COURSE_TYPES).optional().default("必修"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "颜色格式错误").optional().default("#3B82F6"),
  scheduleDayOfWeek: z.coerce.number().int().min(1).max(7).optional(),
  scheduleStartPeriod: z.coerce.number().int().min(1).max(12).optional(),
  scheduleEndPeriod: z.coerce.number().int().min(1).max(12).optional(),
});

export const UpdateCourseSchema = z.object({
  id: z.string().uuid("无效的课程ID"),
  name: z.string().min(1).max(200).optional(),
  code: z.string().max(50).optional().or(z.literal("")),
  semester: z.string().min(1).optional(),
  teacher: z.string().max(100).optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  classroom: z.string().max(100).optional().or(z.literal("")),
  credits: z.coerce.number().min(0).max(20).optional(),
  courseType: z.enum(COURSE_TYPES).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "颜色格式错误").optional(),
  scheduleDayOfWeek: z.coerce.number().int().min(1).max(7).optional(),
  scheduleStartPeriod: z.coerce.number().int().min(1).max(12).optional(),
  scheduleEndPeriod: z.coerce.number().int().min(1).max(12).optional(),
}).refine(
  (data) => {
    const { id: _id, ...fields } = data;
    return Object.values(fields).some((v) => v !== undefined && v !== "");
  },
  { message: "至少需要修改一个字段" }
);

export const CourseQuerySchema = z.object({
  q: z.string().max(100).optional(),
  day: z.coerce.number().int().min(1).max(7).optional(),
});

export type CreateCourseInput = z.infer<typeof CreateCourseSchema>;
export type UpdateCourseInput = z.infer<typeof UpdateCourseSchema>;
export type CourseQueryInput = z.infer<typeof CourseQuerySchema>;
