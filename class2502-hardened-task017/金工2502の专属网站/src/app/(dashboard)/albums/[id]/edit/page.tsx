import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAlbumById } from "@/lib/queries/albums";
import { AlbumForm } from "@/components/features/albums/album-form";
import { Card, CardContent } from "@/components/ui/card";

interface Props { params: Promise<{ id: string }>; }

export default async function EditAlbumPage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user || (user.role !== "class_committee" && user.role !== "admin")) return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑相册</h1><Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">仅班委和管理员可以编辑相册</p></CardContent></Card></div>;
  const album = await getAlbumById(id);
  if (!album) notFound();
  if (user.role !== "admin" && album.created_by !== user.id) return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑相册</h1><Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">只能编辑自己创建的相册</p></CardContent></Card></div>;
  return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑相册</h1><AlbumForm album={album} /></div>;
}
