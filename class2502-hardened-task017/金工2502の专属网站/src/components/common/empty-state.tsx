import { type LucideIcon, Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <Icon className="h-12 w-12 text-muted-foreground/40" strokeWidth={1.5} />
      <h3 className="mt-4 text-lg font-medium text-muted-foreground">{title}</h3>
      {description && <p className="mt-1 text-sm text-muted-foreground/70">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
