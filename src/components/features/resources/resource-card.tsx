import Link from "next/link";
import { Download } from "lucide-react";
import { ResourceCategoryBadge } from "./resource-category-badge";
import type { ResourceListItem } from "@/lib/queries/resources";

export function ResourceCard({ resource }: { resource: ResourceListItem }) {
  return (
    <Link href={`/resources/${resource.id}`} className="block rounded-2xl border border-white/[0.06] bg-[#0C111A] p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <h3 className="truncate text-sm font-medium">{resource.title}</h3>
        <ResourceCategoryBadge category={resource.category} />
      </div>
      {resource.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{resource.description}</p>}
      <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
        {resource.file_url && <span className="flex items-center gap-1"><Download className="h-3 w-3" strokeWidth={1.5} />{resource.file_type ?? "文件"}</span>}
        <span>{resource.download_count} 次下载</span>
      </div>
    </Link>
  );
}
