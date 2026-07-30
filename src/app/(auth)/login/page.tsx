"use client";

import { useActionState } from "react";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AnimatedBorder } from "@/components/ui/animated-border";
import { login } from "@/lib/actions/auth";
import type { ActionResult } from "@/types/api";

interface LoginData { requiresPasswordChange?: boolean; }

export default function LoginPage() {
  const [state, action, isPending] = useActionState<ActionResult<LoginData>, FormData>(
    login, null as unknown as ActionResult<LoginData>
  );

  if (state?.success && state.data?.requiresPasswordChange) { window.location.href = "/change-password"; return null; }
  if (state?.success) { window.location.href = "/dashboard"; return null; }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-sm">
            <GraduationCap className="h-7 w-7 text-primary-foreground" strokeWidth={1.5} />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">金工2502</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">南京财经大学梅西学院</p>
          </div>
        </div>

        <AnimatedBorder>
          <form action={action} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label htmlFor="studentId" className="text-sm font-medium text-foreground">学号</label>
              <Input id="studentId" name="studentId" type="text" inputMode="numeric" maxLength={10} placeholder="输入10位学号" autoComplete="username" disabled={isPending} required />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-sm font-medium text-foreground">密码</label>
              <Input id="password" name="password" type="password" placeholder="输入密码" autoComplete="current-password" disabled={isPending} required />
            </div>

            {state?.success === false && (
              <p className="text-sm text-destructive" role="alert">{state.error.message}</p>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={isPending}>
              {isPending ? "登录中..." : "登录"}
            </Button>

            <p className="text-center text-xs text-muted-foreground">忘记密码? 联系管理员重置</p>
          </form>
        </AnimatedBorder>

        <p className="mt-8 text-center text-xs text-muted-foreground">数字班级平台</p>
      </div>
    </div>
  );
}
