"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createNotice, updateNotice } from "@/lib/actions/notices";
import type { ActionResult } from "@/types/api";
import type { NoticeDetail } from "@/lib/queries/notices";

interface NoticeFormProps {
  notice?: NoticeDetail;
}

export function NoticeForm({ notice }: NoticeFormProps) {
  const isEdit = !!notice;
  const action = isEdit ? updateNotice : createNotice;
  const [state, formAction, isPending] = useActionState<
    ActionResult<{ id?: string }>,
    FormData
  >(action as never, null as unknown as ActionResult<{ id?: string }>);

  // Redirect after create
  if (!isEdit && state?.success && state.data?.id) {
    window.location.href = `/notices/${state.data.id}`;
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEdit ? "编辑通知" : "新建通知"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          {isEdit && <input type="hidden" name="id" value={notice.id} />}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="title" className="text-sm font-medium">标题 *</label>
            <Input id="title" name="title" defaultValue={notice?.title ?? ""} placeholder="输入通知标题" maxLength={255} disabled={isPending} required />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="content" className="text-sm font-medium">正文 *</label>
            <textarea
              id="content"
              name="content"
              defaultValue={notice?.content ?? ""}
              rows={8}
              className="flex min-h-[120px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm shadow-sm transition-colors placeholder:text-muted-foreground hover:border-zinc-300 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="输入通知正文（支持 Markdown）"
              disabled={isPending}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="summary" className="text-sm font-medium">摘要</label>
            <Input id="summary" name="summary" defaultValue={notice?.summary ?? ""} placeholder="简短摘要（可选）" maxLength={500} disabled={isPending} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="category" className="text-sm font-medium">分类</label>
              <select
                id="category"
                name="category"
                defaultValue={notice?.category ?? "general"}
                className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm shadow-sm hover:border-zinc-300 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                disabled={isPending}
              >
                <option value="general">通知</option>
                <option value="urgent">紧急</option>
                <option value="activity">活动</option>
                <option value="academic">学术</option>
                <option value="other">其他</option>
              </select>
            </div>
            <div className="flex flex-col gap-3 pt-6">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isPinned" value="true" defaultChecked={notice?.is_pinned} className="h-4 w-4 rounded border-zinc-300" disabled={isPending} />
                置顶
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isPublished" value="true" defaultChecked={notice?.is_published ?? true} className="h-4 w-4 rounded border-zinc-300" disabled={isPending} />
                立即发布
              </label>
            </div>
          </div>

          {state?.success === false && (
            <p className="text-sm text-destructive" role="alert">{state.error.message}</p>
          )}
          {state?.success && isEdit && (
            <p className="text-sm text-green-700">保存成功</p>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? "保存中..." : isEdit ? "保存修改" : "发布通知"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => window.history.back()} disabled={isPending}>
              取消
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
