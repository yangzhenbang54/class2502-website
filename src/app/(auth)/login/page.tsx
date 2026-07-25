"use client";

import { useActionState } from "react";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { login } from "@/lib/actions/auth";
import type { ActionResult } from "@/types/api";

interface LoginData {
  requiresPasswordChange?: boolean;
}

export default function LoginPage() {
  const [state, action, isPending] = useActionState<ActionResult<LoginData>, FormData>(
    login,
    null as unknown as ActionResult<LoginData>
  );

  // Redirect on success
  if (state?.success && state.data?.requiresPasswordChange) {
    window.location.href = "/change-password";
    return null;
  }
  if (state?.success) {
    window.location.href = "/dashboard";
    return null;
  }

  return (
    <Card className="w-[400px] max-w-[calc(100%-2rem)] shadow-sm">
      <CardHeader className="gap-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
          <GraduationCap className="h-6 w-6 text-primary" strokeWidth={1.5} />
        </div>
        <CardTitle className="text-xl">金工2502</CardTitle>
        <p className="text-sm text-muted-foreground">南京财经大学梅西学院 · 数字班级平台</p>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="studentId" className="text-sm font-medium">
              学号
            </label>
            <Input
              id="studentId"
              name="studentId"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="输入6位学号"
              autoComplete="username"
              disabled={isPending}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              密码
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="输入密码"
              autoComplete="current-password"
              disabled={isPending}
              required
            />
          </div>

          {state?.success === false && (
            <p className="text-sm text-destructive" role="alert">
              {state.error.message}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "登录中..." : "登录"}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            忘记密码? 联系管理员重置
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
