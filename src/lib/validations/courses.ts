import { z } from "zod";

export const COURSE_TYPES = ["必修", "选修", "通识"] as const;

const TimeSlotSchema = z.object({
  weekday: z.number().int().min(1).max(7),
  startPeriod: z.number().int().min(1).max(13),
  endPeriod: z.number().int().min(1).max(13),
  weeks: z.array(z.number().int().min(1).max(30)).optional(),
}).refine((s) => s.startPeriod <= s.endPeriod, { message: "开始节次不能晚于结束节次" });

export const CreateCourseSchema = z.object({
  name: z.string().min(1, "请输入课程名称").max(200),
  code: z.string().max(50).optional().or(z.literal("")),
  semester: z.string().min(1, "请输入学期"),
  teacher: z.string().max(100).optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  classroom: z.string().max(100).optional().or(z.literal("")),
  credits: z.coerce.number().min(0).max(20).optional(),
  courseType: z.enum(COURSE_TYPES).optional().default("必修"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "颜色格式错误").optional().default("#3B82F6"),
  slots: z.array(TimeSlotSchema).min(1, "请至少设置一个上课时间"),
}).refine((d) => {
  for (let i = 0; i < d.slots.length; i++) {
    for (let j = i + 1; j < d.slots.length; j++) {
      const a = d.slots[i]!, b = d.slots[j]!;
      if (a.weekday === b.weekday && a.startPeriod <= b.endPeriod && b.startPeriod <= a.endPeriod) {
        return false;
      }
    }
  }
  return true;
}, { message: "上课时间不能重叠" });

export const UpdateCourseSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200).optional(),
  code: z.string().max(50).optional().or(z.literal("")),
  semester: z.string().min(1).optional(),
  teacher: z.string().max(100).optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  classroom: z.string().max(100).optional().or(z.literal("")),
  credits: z.coerce.number().min(0).max(20).optional(),
  courseType: z.enum(COURSE_TYPES).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  slots: z.array(TimeSlotSchema).optional(),
}).refine((d) => {
  const { id: _, ...rest } = d;
  return Object.values(rest).some((v) => v !== undefined && v !== "");
}, { message: "至少需要修改一个字段" });

export const CourseQuerySchema = z.object({
  q: z.string().max(100).optional(),
  day: z.coerce.number().int().min(1).max(7).optional(),
});

export type CreateCourseInput = z.infer<typeof CreateCourseSchema>;
export type UpdateCourseInput = z.infer<typeof UpdateCourseSchema>;
export type CourseQueryInput = z.infer<typeof CourseQuerySchema>;
