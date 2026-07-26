"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { prepareFileUpload, finalizeFileUpload } from "@/lib/actions/files";
import { formatFileSize } from "@/lib/validations/files";

export function FileUploadDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"select" | "uploading" | "done">("select");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setStep("uploading"); setError("");

    // Step 1: Prepare — Server Action validates and returns controlled path
    const prep = await prepareFileUpload(file.name, file.size, file.type);
    if (!prep.success) { setError(prep.error.message); setStep("select"); return; }

    // Step 2: Browser direct upload to Supabase Storage
    const client = createClient();
    const { error: uploadError } = await client.storage
      .from(prep.data.bucket)
      .upload(prep.data.storagePath, file, { upsert: false, contentType: file.type });

    if (uploadError) {
      console.error("[files/direct-upload]", { status: uploadError["statusCode"], name: uploadError.name, message: uploadError.message });
      setError(`上传失败：${uploadError.message || "请重试"}`); setStep("select"); return;
    }

    // Step 3: Finalize — Server Action verifies + inserts DB record
    const fin = await finalizeFileUpload(prep.data.storagePath, file.name, file.type, file.size, "other", "/");
    if (!fin.success) { setError(fin.error.message); setStep("select"); return; }

    setOpen(false); setFile(null); setStep("select");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setFile(null); setError(""); setStep("select"); } }}>
      <DialogTrigger asChild>
        <Button><Upload className="mr-1.5 h-4 w-4" strokeWidth={1.5} />上传文件</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>上传文件</DialogTitle>
          <DialogDescription>支持 PDF、Word、Excel、PPT、图片、压缩包，最大 50MB</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-white/[0.08] p-8 text-center transition-colors hover:border-primary/50">
            <Upload className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
            <div><p className="text-sm font-medium">{file ? file.name : "点击选择文件"}</p>{file && <p className="mt-1 text-xs text-muted-foreground">{formatFileSize(file.size)}</p>}</div>
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z,.txt,.csv,.jpg,.jpeg,.png,.webp" />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={step === "uploading"}>取消</Button>
            <Button onClick={handleUpload} disabled={!file || step === "uploading"}>{step === "uploading" ? "上传中..." : "确认上传"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
