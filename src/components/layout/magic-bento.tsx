"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { cardHover, btnTap } from "@/lib/motion";

interface BentoCardProps {
  children: ReactNode;
  className?: string;
  glow?: boolean;
  highlight?: boolean;
}

/**
 * MagicBento card — 暖白卡片
 *
 * 映射 ExamCrafts DaisyUI card: outline 0.2s ease-in-out + hover 背景/边框变化
 * hover: 轻微上浮 (max -1px) + 边框对比度增强
 * press: 仅可点击卡片使用，纯信息卡片禁用
 */
export function BentoCard({ children, className, glow = false, highlight = false }: BentoCardProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:border-border/70 hover:shadow-md",
        highlight && "ring-1 ring-primary/15",
        className
      )}
      whileHover={reduce ? undefined : cardHover}
      whileTap={reduce ? undefined : btnTap}
    >
      {glow && (
        <div
          className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
          style={{
            background: "radial-gradient(300px circle at 50% 0%, rgba(113,186,154,0.04), transparent 60%)",
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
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
