"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { getPhotoSignedUrl, deletePhoto } from "@/lib/actions/photos";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Camera } from "lucide-react";
import type { PhotoItem } from "@/lib/queries/albums";

interface Props { photos: PhotoItem[]; canDelete: boolean; page: number; totalPages: number; }

export function PhotoGrid({ photos, canDelete, page, totalPages }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [preview, setPreview] = useState<{ url: string; index: number } | null>(null);
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  // Auto-load thumbnails on mount / page change
  useEffect(() => {
    let cancelled = false;
    const loadThumbnails = async () => {
      for (const photo of photos) {
        if (thumbnails[photo.id]) continue;
        setLoading((prev) => ({ ...prev, [photo.id]: true }));
        try {
          const r = await getPhotoSignedUrl(photo.id, { width: 400, height: 400 });
          if (!cancelled && r.success) {
            setThumbnails((prev) => ({ ...prev, [photo.id]: r.data.signedUrl }));
          }
        } catch { /* ignore single failure */ }
        if (!cancelled) setLoading((prev) => ({ ...prev, [photo.id]: false }));
      }
    };
    loadThumbnails();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos.map((p) => p.id).join(",")]);

  if (photos.length === 0) return <EmptyState icon={Camera} title="暂无照片" description="上传照片后会在这里显示" />;

  const goTo = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(p));
    router.push(`?${params.toString()}`);
  };

  const openPreview = async (photo: PhotoItem, index: number) => {
    if (thumbnails[photo.id]) { setPreview({ url: thumbnails[photo.id]!, index }); return; }
    const r = await getPhotoSignedUrl(photo.id, { width: 1200, height: 1200 });
    if (r.success) {
      setThumbnails((prev) => ({ ...prev, [photo.id]: r.data.signedUrl }));
      setPreview({ url: r.data.signedUrl, index });
    }
  };

  const handleDelete = async (photoId: string) => {
    if (!confirm("确定删除这张照片吗？")) return;
    await deletePhoto(photoId);
    router.refresh();
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {photos.map((photo, i) => (
          <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-100">
            {thumbnails[photo.id] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbnails[photo.id]} alt={photo.title ?? ""} className="h-full w-full object-cover cursor-pointer" onClick={() => openPreview(photo, i)} />
            ) : loading[photo.id] ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <button className="flex h-full w-full items-center justify-center text-xs text-muted-foreground" onClick={() => openPreview(photo, i)}>加载失败，点击重试</button>
            )}
            {canDelete && (
              <button onClick={(e) => { e.stopPropagation(); handleDelete(photo.id); }} className="absolute right-1 top-1 rounded-lg bg-black/40 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => goTo(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm">{page}/{totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => goTo(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90" onClick={() => setPreview(null)} onKeyDown={(e) => { if (e.key === "Escape") setPreview(null); }} tabIndex={0}>
          <button className="absolute right-4 top-4 text-sm text-white" onClick={() => setPreview(null)}>关闭</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview.url} alt="" className="max-h-[90vh] max-w-[90vw] object-contain" onClick={(e) => e.stopPropagation()} />
          {preview.index > 0 && <button className="absolute left-4 text-white" onClick={(e) => { e.stopPropagation(); openPreview(photos[preview.index - 1]!, preview.index - 1); }}><ChevronLeft className="h-8 w-8" /></button>}
          {preview.index < photos.length - 1 && <button className="absolute right-4 text-white" onClick={(e) => { e.stopPropagation(); openPreview(photos[preview.index + 1]!, preview.index + 1); }}><ChevronRight className="h-8 w-8" /></button>}
        </div>
      )}
    </>
  );
}
