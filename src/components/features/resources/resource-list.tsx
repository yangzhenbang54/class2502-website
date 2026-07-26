import { ResourceCard } from "./resource-card";
import { EmptyState } from "@/components/common/empty-state";
import { FileText } from "lucide-react";
import type { ResourceListItem } from "@/lib/queries/resources";

export function ResourceList({ resources }: { resources: ResourceListItem[] }) {
  if (resources.length === 0) return <EmptyState icon={FileText} title="暂无资源" description="当前条件下没有找到学习资源" />;
  return <div className="flex flex-col gap-3">{resources.map((r) => <ResourceCard key={r.id} resource={r} />)}</div>;
}
