"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { restoreTrashItem, permanentDelete } from "@/lib/actions/admin";
import { useState } from "react";

export function RestoreButton({ table, id }: { table: string; id: string }) {
  const [, action, pending] = useActionState(restoreTrashItem, null);
  const [permMode, setPermMode] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  if (permMode) {
    return (
      <form action={async (fd: FormData) => { await permanentDelete(null, fd); }} className="flex items-center gap-2">
        <input type="hidden" name="table" value={table} />
        <input type="hidden" name="id" value={id} />
        <input name="confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="输入'永久删除'" className="h-8 rounded-lg border border-zinc-200 px-2 text-xs" />
        <Button type="submit" variant="destructive" size="sm" disabled={confirmText !== "永久删除"}>确认</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setPermMode(false)}>取消</Button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <form action={action}><input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={id} /><Button type="submit" variant="outline" size="sm" disabled={pending}>恢复</Button></form>
      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setPermMode(true)}>永久删除</Button>
    </div>
  );
}
