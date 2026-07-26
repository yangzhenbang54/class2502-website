"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createAlbum, updateAlbum } from "@/lib/actions/albums";
import type { ActionResult } from "@/types/api";

export function AlbumForm({ album }: { album?: { id: string; title: string; description?: string | null; activity_id?: string | null; is_published?: boolean } }) {
  const isEdit = !!album;
  const action = isEdit ? updateAlbum : createAlbum;
  const [state, formAction, pending] = useActionState<ActionResult<{ id?: string }>, FormData>(action as never, null as unknown as ActionResult<{ id?: string }>);
  if (!isEdit && state?.success && state.data?.id) { window.location.href = `/albums/${state.data.id}`; return null; }

  return (
    <Card>
      <CardHeader><CardTitle>{isEdit ? "编辑相册" : "新建相册"}</CardTitle></CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          {isEdit && <input type="hidden" name="id" value={album.id} />}
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">相册名称 *</label><Input name="title" defaultValue={album?.title ?? ""} maxLength={255} disabled={pending} required /></div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">描述</label><textarea name="description" defaultValue={album?.description ?? ""} rows={3} className="min-h-[80px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm" disabled={pending} /></div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">关联活动 ID</label><Input name="activityId" defaultValue={album?.activity_id ?? ""} placeholder="可选" disabled={pending} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" value="true" defaultChecked={album?.is_published ?? true} disabled={pending} />发布</label>
          {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
          {state?.success && isEdit && <p className="text-sm text-green-700">保存成功</p>}
          <div className="flex gap-3"><Button type="submit" disabled={pending}>{pending ? "保存中..." : isEdit ? "保存" : "创建"}</Button><Button type="button" variant="ghost" onClick={() => window.history.back()} disabled={pending}>取消</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
