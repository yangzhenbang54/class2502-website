import { NoticeCard } from "./notice-card";
import { EmptyState } from "@/components/common/empty-state";
import { AnimatedList } from "@/components/layout/animated-list";
import { Bell } from "lucide-react";
import type { NoticeListItem } from "@/lib/queries/notices";

interface NoticeListProps {
  notices: NoticeListItem[];
}

export function NoticeList({ notices }: NoticeListProps) {
  if (notices.length === 0) {
    return (
      <EmptyState icon={Bell} title="暂无通知" description="当前筛选条件下没有找到通知" />
    );
  }

  return (
    <AnimatedList className="flex flex-col gap-3">
      {notices.map((notice) => (
        <NoticeCard key={notice.id} notice={notice} />
      ))}
    </AnimatedList>
  );
}
