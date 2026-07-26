"use client";

import { useActionState, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createResource, updateResource, getResourceFileOptions } from "@/lib/actions/resources";
import type { ActionResult } from "@/types/api";
import type { ResourceDetail } from "@/lib/queries/resources";
import { Check, FileText } from "lucide-react";

interface ResourceFormProps { resource?: ResourceDetail; }

export function ResourceForm({ resource }: ResourceFormProps) {
  const isEdit = !!resource;
  const action = isEdit ? updateResource : createResource;
  const [state, formAction, pending] = useActionState<ActionResult<{ id?: string }>, FormData>(action as never, null as unknown as ActionResult<{ id?: string }>);
  const [fileOptions, setFileOptions] = useState<{ id: string; original_name: string; file_type: string; file_size: number; created_at: string }[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(resource?.files?.map((f) => f.id) ?? []));

  useEffect(() => {
    getResourceFileOptions().then(setFileOptions).catch(() => {});
  }, []);

  if (!isEdit && state?.success && state.data?.id) { window.location.href = `/resources/${state.data.id}`; return null; }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>{isEdit ? "编辑资源" : "新建资源"}</CardTitle></CardHeader>
        <CardContent>
          <form action={formAction} className="flex flex-col gap-4">
            {isEdit && <input type="hidden" name="id" value={resource.id} />}
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">标题 *</label><Input name="title" defaultValue={resource?.title ?? ""} maxLength={255} disabled={pending} required /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">描述</label><textarea name="description" defaultValue={resource?.description ?? ""} rows={3} className="min-h-[80px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm" disabled={pending} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">分类</label>
                <select name="category" defaultValue={resource?.category ?? "other"} className="h-10 rounded-[10px] border border-input bg-card px-3 text-sm" disabled={pending}>
                  <option value="exam">考试资料</option><option value="note">笔记</option><option value="reference">参考资料</option><option value="exercise">习题</option><option value="other">其他</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">标签</label><Input name="tags" defaultValue={resource?.tags?.join(", ") ?? ""} placeholder="逗号分隔，如: 期末,高数" disabled={pending} /></div>
            </div>

            {/* File selection */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">关联文件</label>
              <input type="hidden" name="fileIds" value={Array.from(selectedIds).join(",")} />
              {fileOptions.length === 0 ? (
                <p className="text-sm text-muted-foreground">暂无可用文件，请先在文件中心上传文件</p>
              ) : (
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-zinc-200 p-2">
                  {fileOptions.map((f) => {
                    const isSelected = selectedIds.has(f.id);
                    return (
                      <button
                        key={f.id} type="button"
                        onClick={() => {
                          const next = new Set(selectedIds);
                          if (isSelected) next.delete(f.id); else next.add(f.id);
                          setSelectedIds(next);
                        }}
                        disabled={pending}
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${isSelected ? "bg-primary/5 text-primary" : "hover:bg-zinc-50"}`}
                      >
                        <FileText className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span className="flex-1 truncate">{f.original_name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{f.file_type}</span>
                        {isSelected ? <Check className="h-4 w-4 shrink-0 text-primary" /> : <div className="h-4 w-4 shrink-0 rounded border border-zinc-300" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
            {state?.success && isEdit && <p className="text-sm text-green-700">保存成功</p>}
            <div className="flex gap-3"><Button type="submit" disabled={pending}>{pending ? "保存中..." : isEdit ? "保存" : "创建"}</Button><Button type="button" variant="ghost" onClick={() => window.history.back()} disabled={pending}>取消</Button></div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
