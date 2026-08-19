import { type LucideIcon, Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted ring-1 ring-white/[0.06]">
        <Icon className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
      </div>
      <h3 className="mt-5 text-sm font-medium text-muted-foreground">{title}</h3>
      {description && <p className="mt-1.5 text-xs text-muted-foreground max-w-64">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
