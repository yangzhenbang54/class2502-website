import { AlbumCard } from "./album-card";
import { EmptyState } from "@/components/common/empty-state";
import { Camera } from "lucide-react";
import type { AlbumListItem } from "@/lib/queries/albums";

export function AlbumList({ albums }: { albums: AlbumListItem[] }) {
  if (albums.length === 0) return <EmptyState icon={Camera} title="暂无相册" description="当前条件下没有找到相册" />;
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{albums.map((a) => <AlbumCard key={a.id} album={a} />)}</div>;
}
