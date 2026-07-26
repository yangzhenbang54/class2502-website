"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { updateStudentRole } from "@/lib/actions/admin";
import type { ActionResult } from "@/types/api";

export function RoleSelect({ studentId, currentRole }: { studentId: string; currentRole: string }) {
  const [state, action, pending] = useActionState<ActionResult<void>, FormData>(updateStudentRole, null as unknown as ActionResult<void>);

  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={studentId} />
      <select name="role" defaultValue={currentRole} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm" disabled={pending}>
        <option value="student">学生</option>
        <option value="class_committee">班委</option>
        <option value="admin">管理员</option>
      </select>
      <Button type="submit" variant="outline" size="sm" disabled={pending}>{pending ? "..." : "修改角色"}</Button>
      {state?.success === false && <span className="text-xs text-destructive">{state.error.message}</span>}
    </form>
  );
}
