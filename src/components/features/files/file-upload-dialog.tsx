"use client";

import { useState, useRef } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { uploadFile } from "@/lib/actions/files";
import { formatFileSize } from "@/lib/validations/files";

export function FileUploadDialog() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const handleUpload = async () => {
    if (!file) return;
    setPending(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "other");
    const result = await uploadFile(null, fd);
    if (result.success) {
      setOpen(false);
      setFile(null);
    } else {
      setError(result.error.message);
    }
    setPending(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setFile(null); setError(""); } }}>
      <DialogTrigger asChild>
        <Button><Upload className="mr-1.5 h-4 w-4" strokeWidth={1.5} />上传文件</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>上传文件</DialogTitle>
          <DialogDescription>支持 PDF、Word、Excel、PPT、图片、压缩包，最大 50MB</DialogDescription>
        </DialogHeader>
        <form ref={formRef} className="flex flex-col gap-4">
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-zinc-200 p-8 text-center transition-colors hover:border-primary/50">
            <Upload className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-medium">{file ? file.name : "点击选择文件"}</p>
              {file && <p className="mt-1 text-xs text-muted-foreground">{formatFileSize(file.size)}</p>}
            </div>
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z,.txt,.csv,.jpg,.jpeg,.png,.webp" />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>取消</Button>
            <Button onClick={handleUpload} disabled={!file || pending}>{pending ? "上传中..." : "确认上传"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
