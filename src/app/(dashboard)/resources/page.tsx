import Link from "next/link"; import { Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth"; import { getResources } from "@/lib/queries/resources";
import { ResourceQuerySchema } from "@/lib/validations/resources";
import { ResourceList } from "@/components/features/resources/resource-list";
import { ResourceFilters } from "@/components/features/resources/resource-filters";
import { ResourcePagination } from "@/components/features/resources/resource-pagination";
import { Button } from "@/components/ui/button";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function ResourcesPage({ searchParams }: Props) {
  const user = await getCurrentUser(); const raw = await searchParams;
  const params = ResourceQuerySchema.parse({ page: raw["page"], pageSize: raw["pageSize"], q: raw["q"], category: raw["category"], tag: raw["tag"], sort: raw["sort"] });
  const { items, total, page, totalPages } = await getResources(params);
  const canCreate = user?.role === "class_committee" || user?.role === "admin";
  return <div className="space-y-6">
    <div className="flex items-center justify-between"><div><h1 className="text-2xl font-semibold">学习资源</h1><p className="mt-1 text-sm text-muted-foreground">共 {total} 个资源</p></div>{canCreate && <Button asChild><Link href="/resources/new"><Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} />新建资源</Link></Button>}</div>
    <ResourceFilters /><ResourceList resources={items} /><ResourcePagination page={page} totalPages={totalPages} total={total} />
  </div>;
}
