"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { toggleStudentActive } from "@/lib/actions/admin";

export function DisableButton({ studentId, isActive }: { studentId: string; isActive: boolean }) {
  const [state, action, pending] = useActionState(toggleStudentActive, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={studentId} />
      <Button type="submit" variant={isActive ? "destructive" : "primary"} disabled={pending}>
        {pending ? "处理中..." : isActive ? "禁用账号" : "启用账号"}
      </Button>
      {state?.success === false && <p className="mt-1 text-xs text-destructive">{state.error.message}</p>}
    </form>
  );
}
