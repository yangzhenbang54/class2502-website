"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { updatePassword } from "@/lib/actions/auth";
import type { ActionResult } from "@/types/api";

export default function ChangePasswordPage() {
  const [state, action, isPending] = useActionState<ActionResult<{ message: string }>, FormData>(
    updatePassword,
    null as unknown as ActionResult<{ message: string }>
  );

  if (state?.success) {
    return (
      <div className="mx-auto max-w-md space-y-6 pt-8 text-center">
        <Card>
          <CardContent className="py-12">
            <p className="text-lg font-medium text-green-700">密码修改成功</p>
            <p className="mt-1 text-sm text-muted-foreground">下次登录时请使用新密码</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">修改密码</h1>
      <Card>
        <CardHeader>
          <CardTitle>设置新密码</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={action} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="newPassword" className="text-sm font-medium">新密码</label>
              <Input id="newPassword" name="newPassword" type="password" placeholder="至少8位，包含字母和数字" disabled={isPending} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="confirmPassword" className="text-sm font-medium">确认新密码</label>
              <Input id="confirmPassword" name="confirmPassword" type="password" placeholder="再次输入新密码" disabled={isPending} required />
            </div>
            {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
            <Button type="submit" disabled={isPending}>{isPending ? "修改中..." : "确认修改"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
