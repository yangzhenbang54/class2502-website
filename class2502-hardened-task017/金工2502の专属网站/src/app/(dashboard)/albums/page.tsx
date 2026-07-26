import Link from "next/link";
import { Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAlbums } from "@/lib/queries/albums";
import { AlbumQuerySchema } from "@/lib/validations/albums";
import { AlbumList } from "@/components/features/albums/album-list";
import { Button } from "@/components/ui/button";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function AlbumsPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;
  const params = AlbumQuerySchema.parse({ page: raw["page"], pageSize: raw["pageSize"], q: raw["q"], activityId: raw["activityId"] });
  const { items, total } = await getAlbums(params);
  const canCreate = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-semibold">班级相册</h1><p className="mt-1 text-sm text-muted-foreground">共 {total} 个相册</p></div>{canCreate && <Button asChild><Link href="/albums/new"><Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} />新建相册</Link></Button>}</div>
      <AlbumList albums={items} />
    </div>
  );
}
