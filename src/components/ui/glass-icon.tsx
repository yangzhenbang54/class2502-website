import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type GlassIconVariant = "copper" | "blue" | "green" | "red" | "muted";

const variantStyles: Record<GlassIconVariant, string> = {
  copper: "bg-accent/15 text-accent ring-accent/20",
  blue: "bg-blue-500/15 text-blue-400 ring-blue-500/20",
  green: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/20",
  red: "bg-red-500/15 text-red-400 ring-red-500/20",
  muted: "bg-white/[0.04] text-[#6F7A8C] ring-white/[0.06]",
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
