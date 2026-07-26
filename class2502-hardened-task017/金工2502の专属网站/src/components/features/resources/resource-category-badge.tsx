import { Badge } from "@/components/ui/badge";

const MAP: Record<string, { variant: "primary" | "success" | "warning" | "default"; label: string }> = {
  exam: { variant: "warning", label: "考试资料" },
  note: { variant: "primary", label: "笔记" },
  reference: { variant: "success", label: "参考资料" },
  exercise: { variant: "default", label: "习题" },
  other: { variant: "default", label: "其他" },
};

export function ResourceCategoryBadge({ category }: { category: string }) {
  const c = MAP[category] ?? MAP["other"]!;
  return <Badge variant={c.variant}>{c.label}</Badge>;
}
