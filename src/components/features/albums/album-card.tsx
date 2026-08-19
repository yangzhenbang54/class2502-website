"use client";

import Link from "next/link";
import { ImageIcon, Images } from "lucide-react";
import { useState } from "react";
import type { AlbumListItem } from "@/lib/queries/albums";

export function AlbumCard({ album }: { album: AlbumListItem }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const hasCover = Boolean(album.cover_photo_url) && !coverFailed;
  const createdAt = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).format(new Date(album.created_at));

  return (
    <Link
      href={`/albums/${album.id}`}
      aria-label={`${album.title}，${album.photo_count} 张照片`}
      className="group relative block overflow-hidden rounded-[14px] border border-[var(--dashboard-line)] bg-[var(--dashboard-paper)] shadow-[0_8px_20px_rgba(23,62,51,0.07)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(23,62,51,0.12)] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[var(--dashboard-forest-soft)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--dashboard-paper)] motion-reduce:transform-none"
    >
      {!hasCover && (
        <>
          <span className="pointer-events-none absolute inset-x-3 top-3 h-36 rounded-[12px] border border-[var(--dashboard-line)] bg-[var(--dashboard-paper-muted)]" aria-hidden="true" />
          <span className="pointer-events-none absolute inset-x-1.5 top-1.5 h-36 rounded-[12px] border border-[var(--dashboard-line)] bg-[var(--dashboard-paper)]" aria-hidden="true" />
        </>
      )}

      <div className="relative z-[1] aspect-[4/3] overflow-hidden bg-[#214b3e]">
        {hasCover ? (
          // Cover URLs may be public or signed external storage URLs, so Next Image cannot safely optimize them here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={album.cover_photo_url ?? undefined}
            alt={`${album.title}的封面`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <div className="relative flex h-full items-center justify-center overflow-hidden bg-[#214b3e]">
            <span className="absolute -left-10 top-5 h-28 w-28 rounded-full bg-[#7da393]/35 blur-2xl" aria-hidden="true" />
            <span className="absolute -bottom-12 right-0 h-36 w-36 rounded-full bg-[#d99a46]/15 blur-3xl" aria-hidden="true" />
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#f7f5ed] shadow-inner" aria-hidden="true">
              <ImageIcon className="h-6 w-6" strokeWidth={1.25} />
            </span>
          </div>
        )}
      </div>

      <div className="relative z-[1] bg-[var(--dashboard-paper)] p-4">
        <h3 className="truncate text-base font-semibold tracking-[-0.02em] text-[var(--dashboard-forest)]">{album.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--dashboard-forest-soft)]">
          <span className="flex items-center gap-1">
            <Images className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            {album.photo_count} 张照片
          </span>
          <time dateTime={album.created_at}>创建于 {createdAt}</time>
          {album.activity && <span className="max-w-full truncate">{album.activity.title}</span>}
        </div>
      </div>
    </Link>
  );
}
