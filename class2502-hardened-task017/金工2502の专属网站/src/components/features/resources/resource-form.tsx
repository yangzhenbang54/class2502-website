"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createResource, updateResource } from "@/lib/actions/resources";
import type { ActionResult } from "@/types/api";
import type {
  ResourceDetail,
  ResourceFileOption,
} from "@/lib/queries/resources";

export function ResourceForm({
  resource,
  fileOptions,
}: {
  resource?: ResourceDetail;
  fileOptions: ResourceFileOption[];
}) {
  const isEdit = !!resource;
  const selectedFileId = resource?.file_url?.startsWith("file:")
    ? resource.file_url.slice("file:".length)
    : "";
  const externalUrl =
    resource?.file_url?.startsWith("http://") ||
    resource?.file_url?.startsWith("https://")
      ? resource.file_url
      : "";
  const action = isEdit ? updateResource : createResource;
  const [state, formAction, pending] = useActionState<ActionResult<{ id?: string }>, FormData>(action as never, null as unknown as ActionResult<{ id?: string }>);
  if (!isEdit && state?.success && state.data?.id) { window.location.href = `/resources/${state.data.id}`; return null; }

  return (
    <Card>
      <CardHeader><CardTitle>{isEdit ? "编辑资源" : "新建资源"}</CardTitle></CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          {isEdit && <input type="hidden" name="id" value={resource.id} />}
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">标题 *</label><Input name="title" defaultValue={resource?.title??""} maxLength={255} disabled={pending} required /></div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">描述</label><textarea name="description" defaultValue={resource?.description??""} rows={3} className="min-h-[80px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm" disabled={pending} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">分类</label><select name="category" defaultValue={resource?.category??"other"} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm" disabled={pending}><option value="exam">考试资料</option><option value="note">笔记</option><option value="reference">参考资料</option><option value="exercise">习题</option><option value="other">其他</option></select></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">标签</label><Input name="tags" defaultValue={resource?.tags?.join(", ")??""} placeholder="逗号分隔，如: 期末,高数" disabled={pending} /></div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">关联文件</label>
            <select
              name="fileId"
              defaultValue={selectedFileId}
              className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm"
              disabled={pending}
            >
              <option value="">不关联文件</option>
              {fileOptions.map((file) => (
                <option key={file.id} value={file.id}>
                  {file.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              文件请先上传到文件中心；关联文件与外部链接只能选择一种。
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">外部链接</label>
            <Input
              name="externalUrl"
              type="url"
              defaultValue={externalUrl}
              placeholder="https://..."
              disabled={pending}
            />
          </div>
          {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
          {state?.success && isEdit && <p className="text-sm text-green-700">保存成功</p>}
          <div className="flex gap-3"><Button type="submit" disabled={pending}>{pending?"保存中...":isEdit?"保存":"创建"}</Button><Button type="button" variant="ghost" onClick={()=>window.history.back()} disabled={pending}>取消</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
