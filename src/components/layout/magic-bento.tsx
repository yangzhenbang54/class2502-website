"use client";

import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BentoCardProps {
  children: ReactNode;
  className?: string;
  glow?: boolean;
  highlight?: boolean;
}

/**
 * MagicBento card — glass card with subtle copper spotlight effect on hover.
 * Used for dashboard bento grid layout.
 */
export function BentoCard({ children, className, glow = false, highlight = false }: BentoCardProps) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0C111A] p-6 shadow-sm transition-all duration-300 hover:border-white/[0.10] hover:shadow-md",
        highlight && "ring-1 ring-accent/20",
        className
      )}
    >
      {glow && (
        <div className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background: "radial-gradient(400px circle at 50% 0%, rgba(213,137,74,0.06), transparent 60%)",
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

interface BentoGridProps {
  children: ReactNode;
  className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4", className)}>
      {children}
    </div>
  );
}
