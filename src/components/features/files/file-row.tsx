"use client";

import { Download, Trash2 } from "lucide-react";
import { FileTypeIcon } from "./file-type-icon";
import { formatFileSize } from "@/lib/validations/files";
import { getSignedDownloadUrl } from "@/lib/actions/files";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import type { FileListItem } from "@/lib/queries/files";

interface FileRowProps {
  file: FileListItem;
  canDelete: boolean;
  onDelete: (id: string) => void;
}

export function FileRow({ file, canDelete, onDelete }: FileRowProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const result = await getSignedDownloadUrl("files", file.file_url);
      if (result.success) {
        window.open(result.data.signedUrl, "_blank");
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-zinc-100 bg-white p-4 shadow-sm">
      <FileTypeIcon mimeType={file.file_type} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{file.original_name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span>{formatFileSize(file.file_size)}</span>
          {file.uploader && <span>{file.uploader.name}</span>}
          <span>{new Date(file.created_at).toLocaleDateString("zh-CN")}</span>
        </div>
      </div>
      <Button variant="ghost" size="icon" onClick={handleDownload} disabled={downloading} title="下载">
        <Download className="h-4 w-4" strokeWidth={1.5} />
      </Button>
      {canDelete && (
        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => onDelete(file.id)} title="删除">
          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
        </Button>
      )}
    </div>
  );
}
