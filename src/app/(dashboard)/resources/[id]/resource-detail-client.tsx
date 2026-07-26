"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil, Download, FileText, Upload, FolderOpen, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ResourceCategoryBadge } from "@/components/features/resources/resource-category-badge";
import { prepareResourceAccess, getFileDownloadUrl, attachFilesToResource, removeFileFromResource, permanentDeleteFile, getResourceFileOptions, deleteResource } from "@/lib/actions/resources";
import { prepareFileUpload, finalizeFileUpload } from "@/lib/actions/files";
import { createClient } from "@/lib/supabase/client";
import { formatFileSize } from "@/lib/validations/files";
import type { ResourceDetail } from "@/lib/queries/resources";

interface Props {
  resource: ResourceDetail;
  currentUserId: string;
  userRole: string;
  resourceId: string;
}

type FileOption = { id: string; original_name: string; file_type: string; file_size: number; created_at: string };

export function ResourceDetailClient({ resource: initialResource, currentUserId, userRole, resourceId }: Props) {
  const router = useRouter();
  const [resource] = useState(initialResource);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [fileOptions, setFileOptions] = useState<FileOption[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pickerLoading, setPickerLoading] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const canManage = userRole === "admin" || (userRole === "class_committee" && resource.uploaded_by === currentUserId);

  const refresh = useCallback(() => { router.refresh(); }, [router]);

  const openPicker = async () => {
    setPickerOpen(true); setPickerLoading(true); setSelectedIds(new Set(resource.files?.map((f) => f.id) ?? []));
    try { const r = await getResourceFileOptions(); setFileOptions(r); } catch { setFileOptions([]); }
    setPickerLoading(false);
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true); setUploadError("");
    const prep = await prepareFileUpload(uploadFile.name, uploadFile.size, uploadFile.type);
    if (!prep.success) { setUploadError(prep.error.message); setUploading(false); return; }
    const client = createClient();
    const { error } = await client.storage.from(prep.data.bucket).upload(prep.data.storagePath, uploadFile, { upsert: false, contentType: uploadFile.type });
    if (error) { setUploadError(error.message); setUploading(false); return; }
    const fin = await finalizeFileUpload(prep.data.storagePath, uploadFile.name, uploadFile.type, uploadFile.size, "other", "/");
    if (!fin.success) { setUploadError(fin.error.message); setUploading(false); return; }
    await attachFilesToResource(resourceId, [fin.data.id]);
    setUploadOpen(false); setUploadFile(null); refresh();
  };

  const handleAttach = async () => {
    const toAdd = Array.from(selectedIds).filter((id) => !(resource.files ?? []).some((f) => f.id === id));
    if (toAdd.length === 0) { setPickerOpen(false); return; }
    await attachFilesToResource(resourceId, toAdd);
    setPickerOpen(false); refresh();
  };

  const handleRemove = async (fileId: string) => {
    if (!confirm("确定要从资源中移除此文件吗？文件仍会保留在文件中心。")) return;
    await removeFileFromResource(resourceId, fileId);
    refresh();
  };

  const handlePermanentDelete = async (fileId: string) => {
    if (!confirm("该操作会从文件中心和所有学习资源中永久删除此文件。确定继续？")) return;
    await permanentDeleteFile(fileId);
    refresh();
  };

  const handleDownload = async (fileId: string) => {
    const r = await getFileDownloadUrl(fileId);
    if (r.success) window.open(r.data.signedUrl, "_blank");
  };

  const filtered = fileOptions.filter((f) => !searchQ || f.original_name.toLowerCase().includes(searchQ.toLowerCase()));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/resources" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" strokeWidth={1.5} />返回资源列表</Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4"><CardTitle className="text-xl">{resource.title}</CardTitle><ResourceCategoryBadge category={resource.category} /></div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">{resource.uploader && <span>上传者：{resource.uploader.name}</span>}<span>{new Date(resource.created_at).toLocaleDateString("zh-CN")}</span><span>{resource.download_count} 次下载</span><span>{resource.fileCount} 个文件</span></div>
        </CardHeader>
        <CardContent className="space-y-6">
          {resource.description && <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{resource.description}</p>}
          {resource.tags && resource.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{resource.tags.map((t) => <Badge key={t} variant="default">{t}</Badge>)}</div>}

          {/* Legacy file download */}
          {resource.file_url && !resource.files?.length && (
            <Button onClick={async () => { const r = await prepareResourceAccess(resourceId); if (r.success && r.data.type === "storage") window.open(r.data.signedUrl, "_blank"); }}><Download className="mr-1.5 h-4 w-4" />下载</Button>
          )}

          {/* Action buttons */}
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
                <DialogTrigger asChild><Button variant="outline"><Upload className="mr-1.5 h-4 w-4" />上传文件</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>上传文件到"{resource.title}"</DialogTitle></DialogHeader>
                  <div className="space-y-3">
                    <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-zinc-200 p-8 text-center hover:border-primary/50">
                      <Upload className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
                      <span className="text-sm">{uploadFile ? uploadFile.name : "点击选择文件"}</span>
                      {uploadFile && <span className="text-xs text-muted-foreground">{formatFileSize(uploadFile.size)}</span>}
                      <input type="file" className="hidden" onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)} />
                    </label>
                    {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}
                    <div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setUploadOpen(false)} disabled={uploading}>取消</Button><Button onClick={handleUpload} disabled={!uploadFile || uploading}>{uploading ? "上传中..." : "确认上传"}</Button></div>
                  </div>
                </DialogContent>
              </Dialog>
              <Dialog open={pickerOpen} onOpenChange={(v) => { setPickerOpen(v); if (v) openPicker(); }}>
                <DialogTrigger asChild><Button variant="outline"><FolderOpen className="mr-1.5 h-4 w-4" />从文件中心选择</Button></DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader><DialogTitle>从文件中心选择</DialogTitle></DialogHeader>
                  <div className="space-y-3">
                    <Input placeholder="搜索文件名..." value={searchQ} onChange={(e) => setSearchQ(e.target.value)} />
                    {pickerLoading ? <p className="py-4 text-center text-sm text-muted-foreground">加载中...</p> : (
                      <div className="max-h-64 space-y-1 overflow-y-auto">
                        {filtered.map((f) => {
                          const alreadyLinked = (resource.files ?? []).some((rf) => rf.id === f.id);
                          const isSelected = selectedIds.has(f.id);
                          return (
                            <button key={f.id} type="button" onClick={() => { const next = new Set(selectedIds); if (isSelected) { next.delete(f.id); } else { next.add(f.id); } setSelectedIds(next); }} disabled={alreadyLinked}
                              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${alreadyLinked ? "cursor-not-allowed bg-zinc-50 text-zinc-400" : isSelected ? "bg-primary/5 text-primary" : "hover:bg-zinc-50"}`}>
                              <FileText className="h-4 w-4 shrink-0" /><span className="flex-1 truncate">{f.original_name}</span><span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(f.file_size)}</span>
                              {alreadyLinked ? <span className="shrink-0 text-xs text-zinc-400">已添加</span> : isSelected ? <span className="shrink-0 text-xs text-primary">已选</span> : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setPickerOpen(false)}>取消</Button><Button onClick={handleAttach} disabled={Array.from(selectedIds).filter((id) => !(resource.files ?? []).some((f) => f.id === id)).length === 0}>确认关联</Button></div>
                  </div>
                </DialogContent>
              </Dialog>
              <Button variant="outline" asChild><Link href={`/resources/${resourceId}/edit`}><Pencil className="mr-1.5 h-4 w-4" />编辑</Link></Button>
              <Button variant="outline" className="text-destructive hover:text-destructive" onClick={async () => { if (confirm("确定要删除此学习资源吗？")) { const fd = new FormData(); fd.set("id", resourceId); await deleteResource(null, fd); router.push("/resources"); } }}><Trash2 className="mr-1.5 h-4 w-4" />删除</Button>
            </div>
          )}

          {/* File list */}
          <div>
            <h3 className="mb-3 text-sm font-medium">关联文件 ({resource.fileCount})</h3>
            {(!resource.files || resource.files.length === 0) ? (
              <div className="rounded-xl border border-dashed border-zinc-200 py-8 text-center">
                <FileText className="mx-auto h-8 w-8 text-zinc-300" strokeWidth={1.5} />
                <p className="mt-2 text-sm text-muted-foreground">该学习资源暂未添加文件</p>
                {canManage && <p className="mt-1 text-xs text-muted-foreground">点击上方"上传文件"或"从文件中心选择"添加</p>}
              </div>
            ) : (
              <div className="space-y-2">
                {resource.files.map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded-xl border border-zinc-100 bg-white px-4 py-3 text-sm shadow-sm">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <FileText className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{f.original_name}</p>
                        <p className="text-xs text-muted-foreground">{f.file_type} · {f.file_size ? formatFileSize(f.file_size) : ""} {f.uploader ? "· " + f.uploader.name : ""} · {new Date(f.created_at).toLocaleDateString("zh-CN")}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => handleDownload(f.id)}><Download className="h-4 w-4" /></Button>
                      {canManage && (
                        <>
                          <Button variant="ghost" size="sm" className="text-amber-600 hover:text-amber-700" onClick={() => handleRemove(f.id)}><X className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handlePermanentDelete(f.id)}><Trash2 className="h-4 w-4" /></Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Permanent delete confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>永久删除</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">该操作会从文件中心和所有学习资源中永久删除此文件，不可恢复。</p>
          <div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setDeleteConfirm(null)}>取消</Button><Button variant="destructive" onClick={() => { if (deleteConfirm) { handlePermanentDelete(deleteConfirm); setDeleteConfirm(null); } }}>确认删除</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
