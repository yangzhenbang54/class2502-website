"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { preparePhotoUploads, finalizePhotoUploads } from "@/lib/actions/photos";

export function PhotoUploadDialog({ albumId }: { albumId: string }) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true); setError("");

    const meta = files.map((f) => ({ name: f.name, size: f.size, type: f.type }));
    const prep = await preparePhotoUploads(albumId, meta);
    if (!prep.success) { setError(prep.error?.message ?? "准备上传失败"); setUploading(false); return; }

    const client = createClient();
    const results: { storagePath: string; name: string; size: number; type: string }[] = [];
    let hasError = false;
    const data = prep.data!;

    for (let i = 0; i < files.length; i++) {
      const f = files[i]!;
      const p = data.paths[i]!;
      setProgress((prev) => ({ ...prev, [f.name]: 0 }));

      const { error: uploadError } = await client.storage.from(data.bucket).upload(p.storagePath, f, { upsert: false, contentType: f.type });
      if (uploadError) { hasError = true; continue; }
      setProgress((prev) => ({ ...prev, [f.name]: 100 }));
      results.push(p);
    }

    if (results.length > 0) {
      const fin = await finalizePhotoUploads(albumId, results);
      if (fin.success && fin.data?.errors?.length) setError(`部分上传失败: ${fin.data.errors.join(", ")}`);
    }
    if (hasError) setError("部分文件上传失败");

    setUploading(false); setFiles([]); setProgress({});
    if (results.length > 0) { setOpen(false); window.location.reload(); }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setFiles([]); setError(""); } }}>
      <DialogTrigger asChild><Button variant="outline" size="sm"><Upload className="mr-1 h-4 w-4" strokeWidth={1.5} />上传照片</Button></DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>上传照片</DialogTitle><DialogDescription>支持 JPEG、PNG、WebP，单张最大 10MB，一次最多 10 张</DialogDescription></DialogHeader>
        <div className="flex flex-col gap-3">
          <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
          <button onClick={() => inputRef.current?.click()} className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-white/[0.08] p-8 text-center hover:border-primary/50">
            <Upload className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
            <span className="text-sm">{files.length > 0 ? `已选择 ${files.length} 张` : "点击选择照片"}</span>
          </button>
          {files.length > 0 && (
            <div className="max-h-32 space-y-1 overflow-y-auto">
              {files.map((f) => (<div key={f.name} className="flex items-center justify-between text-xs"><span className="truncate">{f.name}</span>{progress[f.name] !== undefined && <span className="text-muted-foreground">{progress[f.name]}%</span>}<button onClick={() => setFiles(files.filter((x) => x !== f))}><X className="h-3 w-3" /></button></div>))}
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setOpen(false)} disabled={uploading}>取消</Button><Button onClick={handleUpload} disabled={files.length === 0 || uploading}>{uploading ? "上传中..." : "开始上传"}</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
