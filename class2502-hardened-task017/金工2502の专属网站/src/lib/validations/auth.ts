import { z } from "zod";

export const LoginSchema = z.object({
  studentId: z
    .string()
    .min(1, "请输入学号")
    .regex(/^\d{10}$/, "学号为10位数字"),
  password: z
    .string()
    .min(1, "请输入密码")
    .min(8, "密码至少8位"),
});

export const ChangePasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "密码至少8位")
      .regex(/[a-zA-Z]/, "密码必须包含字母")
      .regex(/[0-9]/, "密码必须包含数字"),
    confirmPassword: z.string().min(1, "请确认新密码"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof LoginSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
