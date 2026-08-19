import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type GlassIconVariant = "copper" | "primary" | "green" | "red" | "muted";

const variantStyles: Record<GlassIconVariant, string> = {
  copper: "bg-amber-50 text-amber-600 ring-amber-200",
  primary: "bg-primary/10 text-primary ring-primary/20",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-200",
  red: "bg-red-50 text-red-500 ring-red-200",
  muted: "bg-muted text-muted-foreground ring-border",
};

interface GlassIconProps {
  icon: LucideIcon;
  variant?: GlassIconVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function GlassIcon({ icon: Icon, variant = "muted", size = "md", className }: GlassIconProps) {
  const sizeClass = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-14 w-14" : "h-10 w-10";
  const iconSize = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-7 w-7" : "h-5 w-5";

  return (
    <div className={cn("flex items-center justify-center rounded-xl ring-1", sizeClass, variantStyles[variant], className)}>
      <Icon className={iconSize} strokeWidth={1.5} />
    </div>
  );
}
