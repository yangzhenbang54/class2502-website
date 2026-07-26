import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAlbumById, getAlbumPhotos } from "@/lib/queries/albums";
import { PhotoQuerySchema } from "@/lib/validations/albums";
import { PhotoGrid } from "@/components/features/albums/photo-grid";
import { PhotoUploadDialog } from "@/components/features/albums/photo-upload-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface Props { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function AlbumDetailPage({ params, searchParams }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;
  const album = await getAlbumById(id);
  if (!album || (!album.is_published && user?.role === "student")) notFound();

  const raw = await searchParams;
  const qp = PhotoQuerySchema.parse({ page: raw["page"], pageSize: raw["pageSize"] });
  const { items: photos, page, totalPages } = await getAlbumPhotos(id, qp);
  const canEdit = user?.role === "admin" || (user?.role === "class_committee" && album.created_by === user.id);
  const canUpload = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="space-y-6">
      <Link href="/albums" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" strokeWidth={1.5} />返回相册列表</Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div><h1 className="text-xl font-semibold">{album.title}</h1>{album.description && <p className="mt-1 text-sm text-muted-foreground">{album.description}</p>}</div>
            <div className="flex items-center gap-2">
              {canUpload && <PhotoUploadDialog albumId={id} />}
              {canEdit && <Button variant="outline" size="sm" asChild><Link href={`/albums/${id}/edit`}><Pencil className="mr-1 h-4 w-4" strokeWidth={1.5} />编辑</Link></Button>}
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>{album.photo_count} 张照片</span>
            {album.creator && <span>创建者：{album.creator.name}</span>}
            {album.activity && <span>活动：{album.activity.title}</span>}
          </div>
        </CardHeader>
        <CardContent>
          <PhotoGrid photos={photos} albumId={id} canDelete={canEdit} page={page} totalPages={totalPages} />
        </CardContent>
      </Card>
    </div>
  );
}
