import { ActivityCard } from "./activity-card";
import { EmptyState } from "@/components/common/empty-state";
import { Calendar } from "lucide-react";
import type { ActivityListItem } from "@/lib/queries/activities";

export function ActivityList({ activities }: { activities: ActivityListItem[] }) {
  if (activities.length === 0) return <EmptyState icon={Calendar} title="暂无活动" description="当前筛选条件下没有找到活动" />;
  return <div className="flex flex-col gap-3">{activities.map((a) => <ActivityCard key={a.id} activity={a} />)}</div>;
}
