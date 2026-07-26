"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteCourse } from "@/lib/actions/courses";

export function CourseDeleteButton({ courseId }: { courseId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    setPending(true);
    const fd = new FormData();
    fd.set("id", courseId);
    const r = await deleteCourse(null, fd);
    if (r.success) { setOpen(false); router.push("/courses"); router.refresh(); }
    setPending(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="text-destructive hover:text-destructive"><Trash2 className="mr-1.5 h-4 w-4" strokeWidth={1.5} />删除</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>确认删除</DialogTitle>
          <DialogDescription>此操作将删除该课程及其所有课件。删除后可从回收站恢复。</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>取消</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={pending}>{pending ? "删除中..." : "确认删除"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
