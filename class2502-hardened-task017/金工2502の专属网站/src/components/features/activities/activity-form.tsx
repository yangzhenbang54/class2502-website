"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createActivity, updateActivity } from "@/lib/actions/activities";
import { timestamptzToLocal } from "@/lib/activity-timezone";
import type { ActionResult } from "@/types/api";
import type { ActivityDetail } from "@/lib/queries/activities";

export function ActivityForm({ activity }: { activity?: ActivityDetail }) {
  const isEdit = !!activity;
  const action = isEdit ? updateActivity : createActivity;
  const [state, formAction, pending] = useActionState<ActionResult<{ id?: string }>, FormData>(action as never, null as unknown as ActionResult<{ id?: string }>);

  if (!isEdit && state?.success && state.data?.id) {
    window.location.href = `/activities/${state.data.id}`;
    return null;
  }

  return (
    <Card>
      <CardHeader><CardTitle>{isEdit ? "编辑活动" : "新建活动"}</CardTitle></CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          {isEdit && <input type="hidden" name="id" value={activity.id} />}
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">活动标题 *</label><Input name="title" defaultValue={activity?.title ?? ""} maxLength={255} disabled={pending} required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">开始时间 *</label><Input name="startTime" type="datetime-local" defaultValue={activity?.start_time ? timestamptzToLocal(activity.start_time) : ""} disabled={pending} required /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">结束时间</label><Input name="endTime" type="datetime-local" defaultValue={activity?.end_time ? timestamptzToLocal(activity.end_time) : ""} disabled={pending} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">地点</label><Input name="location" defaultValue={activity?.location ?? ""} maxLength={255} disabled={pending} /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">人数上限</label><Input name="maxParticipants" type="number" min={1} defaultValue={activity?.max_participants?.toString() ?? ""} placeholder="不限" disabled={pending} /></div>
          </div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">状态</label>
            <select name="status" defaultValue={activity?.status ?? "draft"} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm" disabled={pending}>
              <option value="draft">草稿</option><option value="open">开放报名</option><option value="ongoing">进行中</option><option value="ended">已结束</option><option value="cancelled">已取消</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">活动描述</label><textarea name="description" defaultValue={activity?.description ?? ""} rows={4} className="min-h-[80px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm" placeholder="活动详情" disabled={pending} /></div>
          {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
          {state?.success && isEdit && <p className="text-sm text-green-700">保存成功</p>}
          <div className="flex gap-3"><Button type="submit" disabled={pending}>{pending ? "保存中..." : isEdit ? "保存修改" : "创建活动"}</Button><Button type="button" variant="ghost" onClick={() => window.history.back()} disabled={pending}>取消</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
