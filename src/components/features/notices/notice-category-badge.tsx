import { Badge } from "@/components/ui/badge";

const CATEGORY_MAP: Record<string, { variant: "warning" | "primary" | "default"; label: string }> = {
  urgent: { variant: "warning", label: "紧急" },
  activity: { variant: "primary", label: "活动" },
  academic: { variant: "primary", label: "学术" },
  general: { variant: "default", label: "通知" },
  other: { variant: "default", label: "其他" },
};

export function NoticeCategoryBadge({ category }: { category: string }) {
  const config = CATEGORY_MAP[category] ?? CATEGORY_MAP["general"]!;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
