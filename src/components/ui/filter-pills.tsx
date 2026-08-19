"use client";

import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface FilterPillItem {
  value: string;
  label: string;
}

interface FilterPillsProps {
  items: readonly FilterPillItem[];
  value: string;
  onValueChange: (value: string) => void;
  ariaLabel: string;
  /** A stable, page-specific name so independent controls never share an indicator. */
  id: string;
}

/**
 * A horizontally-scrollable, single-choice filter control with a restrained
 * shared-layout indicator. It deliberately remains one row on narrow screens.
 */
export function FilterPills({ items, value, onValueChange, ariaLabel, id }: FilterPillsProps) {
  const reduceMotion = useReducedMotion();

  return (
    <LayoutGroup id={id}>
      <div
        aria-label={ariaLabel}
        className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
      >
        <div className="inline-flex min-w-max gap-1 rounded-[12px] bg-[var(--dashboard-paper)] p-1">
          {items.map((item) => {
            const isActive = item.value === value;

            return (
              <button
                key={item.value}
                aria-pressed={isActive}
                className={cn(
                  "relative isolate min-h-11 shrink-0 rounded-[12px] px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive
                    ? "text-[var(--dashboard-forest)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => onValueChange(item.value)}
                type="button"
              >
                {isActive ? (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-[12px] bg-[color:var(--dashboard-sage)]/30"
                    layoutId={`filter-pill-indicator-${id}`}
                    transition={reduceMotion ? { duration: 0 } : { type: "spring", bounce: 0.14, duration: 0.35 }}
                  />
                ) : null}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </LayoutGroup>
  );
}
