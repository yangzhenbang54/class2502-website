"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { updatePassword } from "@/lib/actions/auth";
import type { ActionResult } from "@/types/api";

interface UpdatePasswordData {
  message: string;
}

export default function ChangePasswordPage() {
  const [state, action, isPending] = useActionState<ActionResult<UpdatePasswordData>, FormData>(
    updatePassword,
    null as unknown as ActionResult<UpdatePasswordData>
  );

  // Redirect on success
  if (state?.success) {
    window.location.href = "/dashboard";
    return null;
  }

  return (
    <Card className="w-[400px] max-w-[calc(100%-2rem)] shadow-sm">
      <CardHeader className="gap-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50">
          <ShieldCheck className="h-6 w-6 text-amber-600" strokeWidth={1.5} />
        </div>
        <CardTitle className="text-xl">首次登录 · 修改密码</CardTitle>
        <p className="text-sm text-muted-foreground">为了账号安全，请设置一个新密码</p>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="newPassword" className="text-sm font-medium">
              新密码
            </label>
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              placeholder="至少8位，包含字母和数字"
              autoComplete="new-password"
              disabled={isPending}
              required
            />
            <p className="text-xs text-muted-foreground">至少8位，必须包含字母和数字</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirmPassword" className="text-sm font-medium">
              确认新密码
            </label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              placeholder="再次输入新密码"
              autoComplete="new-password"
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
            {isPending ? "修改中..." : "确认修改"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
