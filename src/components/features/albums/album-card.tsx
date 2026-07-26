import Link from "next/link";
import { ImageIcon, Images } from "lucide-react";
import type { AlbumListItem } from "@/lib/queries/albums";

export function AlbumCard({ album }: { album: AlbumListItem }) {
  return (
    <Link href={`/albums/${album.id}`} className="group block overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0C111A] shadow-sm transition-shadow hover:shadow-md">
      <div className="flex h-40 items-center justify-center bg-[#0F1620]">
        {album.cover_photo_url ? (
          <div className="h-full w-full bg-white/[0.04]" />
        ) : (
          <ImageIcon className="h-10 w-10 text-[#4A5368]" strokeWidth={1} />
        )}
      </div>
      <div className="p-4">
        <h3 className="truncate text-sm font-medium">{album.title}</h3>
        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Images className="h-3 w-3" strokeWidth={1.5} />{album.photo_count}</span>
          {album.activity && <span>{album.activity.title}</span>}
        </div>
      </div>
    </Link>
  );
}
