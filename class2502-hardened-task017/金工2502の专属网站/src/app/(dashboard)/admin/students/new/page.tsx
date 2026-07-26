"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createStudent } from "@/lib/actions/admin";
import type { ActionResult } from "@/types/api";

export default function NewStudentPage() {
  const [state, action, pending] = useActionState<ActionResult<{ id: string; tempPassword: string }>, FormData>(createStudent, null as unknown as ActionResult<{ id: string; tempPassword: string }>);

  if (state?.success) {
    return <div className="mx-auto max-w-md space-y-6 pt-8">
      <Card><CardHeader><CardTitle>学生创建成功</CardTitle></CardHeader><CardContent className="space-y-3">
        <div className="rounded-xl bg-amber-50 p-4 text-sm"><p className="font-medium text-amber-800">临时密码（仅显示一次）</p><p className="mt-1 font-mono text-lg tabular-nums">{state.data.tempPassword}</p></div>
        <p className="text-xs text-muted-foreground">请立即告知学生此密码。学生首次登录后将被要求修改密码。</p>
        <Button onClick={() => window.location.reload()} variant="outline" className="w-full">创建另一个学生</Button>
      </CardContent></Card></div>;
  }

  return <div className="mx-auto max-w-md space-y-6">
    <h1 className="text-2xl font-semibold">新建学生</h1>
    <Card>
      <CardHeader><CardTitle>学生信息</CardTitle></CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">学号 *</label><Input name="studentId" placeholder="6位数字" maxLength={6} disabled={pending} required /></div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">姓名 *</label><Input name="name" placeholder="真实姓名" maxLength={100} disabled={pending} required /></div>
          {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
          <Button type="submit" disabled={pending}>{pending ? "创建中..." : "创建学生"}</Button>
        </form>
      </CardContent>
    </Card>
  </div>;
}
