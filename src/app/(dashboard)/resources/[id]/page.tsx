import Link from "next/link"; import { notFound } from "next/navigation"; import { ArrowLeft, Pencil } from "lucide-react";
import { getCurrentUser } from "@/lib/auth"; import { getResourceById } from "@/lib/queries/resources";
import { recordDownload } from "@/lib/actions/resources";
import { ResourceCategoryBadge } from "@/components/features/resources/resource-category-badge";
import { Button } from "@/components/ui/button"; import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Props { params: Promise<{ id: string }>; }

export default async function ResourceDetailPage({ params }: Props) {
  const user = await getCurrentUser(); const { id } = await params;
  const resource = await getResourceById(id); if (!resource) notFound();
  const canEdit = user?.role === "admin" || (user?.role === "class_committee" && resource.uploaded_by === user.id);

  return <div className="mx-auto max-w-3xl space-y-6">
    <Link href="/resources" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" strokeWidth={1.5} />返回资源列表</Link>
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4"><CardTitle className="text-xl">{resource.title}</CardTitle><ResourceCategoryBadge category={resource.category} /></div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">{resource.uploader && <span>上传者：{resource.uploader.name}</span>}<span>{new Date(resource.created_at).toLocaleDateString("zh-CN")}</span><span>{resource.download_count} 次下载</span></div>
      </CardHeader>
      <CardContent className="space-y-6">
        {resource.description && <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{resource.description}</p>}
        {resource.tags && resource.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{resource.tags.map((t)=><Badge key={t} variant="default">{t}</Badge>)}</div>}
        <div className="flex gap-3">
          {resource.file_url && (
            <form action={async()=>{"use server";await recordDownload(resource.id);}}><Button type="submit">下载文件</Button></form>
          )}
          {canEdit && <Button variant="outline" asChild><Link href={`/resources/${id}/edit`}><Pencil className="mr-1.5 h-4 w-4" strokeWidth={1.5} />编辑</Link></Button>}
        </div>
      </CardContent>
    </Card>
  </div>;
}
