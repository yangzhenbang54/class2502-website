"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { resetStudentPassword } from "@/lib/actions/admin";

export function ResetPasswordButton({ studentId }: { studentId: string }) {
  const [state, action, pending] = useActionState(resetStudentPassword, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={studentId} />
      <Button type="submit" variant="outline" disabled={pending} onClick={(e) => { if (!confirm("确定要重置密码吗？")) e.preventDefault(); }}>
        {pending ? "重置中..." : "重置密码"}
      </Button>
      {state?.success && state.data?.tempPassword && (
        <p className="mt-1 font-mono text-xs text-amber-700">临时密码: {state.data.tempPassword}</p>
      )}
      {state?.success === false && <p className="mt-1 text-xs text-destructive">{state.error.message}</p>}
    </form>
  );
}
