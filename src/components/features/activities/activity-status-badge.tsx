import { Badge } from "@/components/ui/badge";

const STATUS_MAP: Record<string, { variant: "primary" | "success" | "warning" | "default" | "destructive"; label: string }> = {
  draft: { variant: "default", label: "草稿" },
  open: { variant: "success", label: "报名中" },
  ongoing: { variant: "primary", label: "进行中" },
  ended: { variant: "default", label: "已结束" },
  cancelled: { variant: "destructive", label: "已取消" },
};

export function ActivityStatusBadge({ status }: { status: string }) {
  const config = STATUS_MAP[status] ?? STATUS_MAP["draft"]!;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
