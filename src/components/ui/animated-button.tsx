"use client";

import { forwardRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface AnimatedButtonProps {
  children: ReactNode;
  className?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  "aria-label"?: string;
}

/**
 * Specular Button — inspired by React Bits Specular Button.
 * Subtle shine sweep on hover + press-down scale.
 * Falls back to static button when reduced motion or disabled.
 */
export const AnimatedButton = forwardRef<HTMLButtonElement, AnimatedButtonProps>(
  function AnimatedButton({ children, className, type = "button", disabled, loading, onClick, ...props }, ref) {
    const reduce = useReducedMotion();
    const isDisabled = disabled || loading;

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        onClick={onClick}
        className={cn(
          "relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-[10px] bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        whileTap={reduce || isDisabled ? undefined : { scale: 0.97 }}
        transition={{ duration: 0.15 }}
        {...props}
      >
        {!reduce && !isDisabled && (
          <span className="pointer-events-none absolute inset-0 -translate-x-full animate-[shimmer_2s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        )}
        {loading ? "处理中..." : children}
      </motion.button>
    );
  }
);
