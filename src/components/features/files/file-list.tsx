"use client";

import { useState } from "react";
import { FileRow } from "./file-row";
import { EmptyState } from "@/components/common/empty-state";
import { Folder } from "lucide-react";
import { deleteFile } from "@/lib/actions/files";
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { FileListItem } from "@/lib/queries/files";

interface FileListProps {
  files: FileListItem[];
  userRole?: string;
  userId?: string;
}

export function FileList({ files, userRole, userId }: FileListProps) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (files.length === 0) {
    return <EmptyState icon={Folder} title="暂无文件" description="当前筛选条件下没有找到文件" />;
  }

  const handleDelete = async () => {
    if (!deleteId) return;
    setPending(true);
    const fd = new FormData();
    fd.set("id", deleteId);
    await deleteFile(null, fd);
    setDeleteId(null);
    setPending(false);
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        {files.map((f) => (
          <FileRow
            key={f.id}
            file={f}
            canDelete={userRole === "admin" || (userRole === "class_committee" && userId === f.uploader?.name ? f.uploader?.name === undefined : false)}
            onDelete={setDeleteId}
          />
        ))}
      </div>
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>此操作将删除该文件。删除后可从回收站恢复。</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setDeleteId(null)} disabled={pending}>取消</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={pending}>{pending ? "删除中..." : "确认删除"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
