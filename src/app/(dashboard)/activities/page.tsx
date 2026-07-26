import Link from "next/link";
import { Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getActivities } from "@/lib/queries/activities";
import { ActivityQuerySchema } from "@/lib/validations/activities";
import { ActivityList } from "@/components/features/activities/activity-list";
import { ActivityFilters } from "@/components/features/activities/activity-filters";
import { ActivityPagination } from "@/components/features/activities/activity-pagination";
import { Button } from "@/components/ui/button";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function ActivitiesPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;
  const params = ActivityQuerySchema.parse({ page: raw["page"], pageSize: raw["pageSize"], q: raw["q"], status: raw["status"] });
  const { items, total, page, totalPages } = await getActivities(params);
  const canCreate = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-semibold tracking-tight">活动中心</h1><p className="mt-1 text-sm text-muted-foreground">共 {total} 个活动</p></div>
        {canCreate && <Button asChild><Link href="/activities/new"><Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} />新建活动</Link></Button>}
      </div>
      <ActivityFilters />
      <ActivityList activities={items} />
      <ActivityPagination page={page} totalPages={totalPages} total={total} />
    </div>
  );
}
