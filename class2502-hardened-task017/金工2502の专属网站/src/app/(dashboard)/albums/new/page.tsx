import { getCurrentUser } from "@/lib/auth";
import { AlbumForm } from "@/components/features/albums/album-form";
import { Card, CardContent } from "@/components/ui/card";

export default async function NewAlbumPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "class_committee" && user.role !== "admin")) return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">新建相册</h1><Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">仅班委和管理员可以创建相册</p></CardContent></Card></div>;
  return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">新建相册</h1><AlbumForm /></div>;
}
