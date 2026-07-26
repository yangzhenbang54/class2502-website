import Link from "next/link"; import { notFound } from "next/navigation"; import { ArrowLeft, Pencil, Download, FileText } from "lucide-react";
import { getCurrentUser } from "@/lib/auth"; import { getResourceById } from "@/lib/queries/resources";
import { ResourceCategoryBadge } from "@/components/features/resources/resource-category-badge";
import { Button } from "@/components/ui/button"; import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DownloadButton } from "./download-button";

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
        <div className="flex items-center gap-4 text-xs text-muted-foreground">{resource.uploader && <span>上传者：{resource.uploader.name}</span>}<span>{new Date(resource.created_at).toLocaleDateString("zh-CN")}</span><span>{resource.download_count} 次下载</span><span>{resource.fileCount} 个文件</span></div>
      </CardHeader>
      <CardContent className="space-y-6">
        {resource.description && <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{resource.description}</p>}
        {resource.tags && resource.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{resource.tags.map((t)=><Badge key={t} variant="default">{t}</Badge>)}</div>}

        {/* Legacy single file download */}
        {resource.file_url && !resource.files?.length && <DownloadButton resourceId={resource.id} />}

        {/* Attached files list */}
        {resource.files && resource.files.length > 0 && (
          <div>
            <h3 className="mb-3 text-sm font-medium">关联文件 ({resource.files.length})</h3>
            <div className="space-y-2">
              {resource.files.map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-2.5 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                    <span className="truncate">{f.original_name}</span>
                    {f.file_size && <span className="shrink-0 text-xs text-muted-foreground">({(f.file_size / 1024).toFixed(1)} KB)</span>}
                  </div>
                  {f.file_url && (
                    <a href={`/api/download/${f.id}`} className="shrink-0 text-primary hover:underline">
                      <Download className="h-4 w-4" strokeWidth={1.5} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3">
          {canEdit && <Button variant="outline" asChild><Link href={`/resources/${id}/edit`}><Pencil className="mr-1.5 h-4 w-4" strokeWidth={1.5} />编辑</Link></Button>}
        </div>
      </CardContent>
    </Card>
  </div>;
}
