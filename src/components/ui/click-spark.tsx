"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ClickSparkProps {
  children: ReactNode;
  sparkColor?: string;
  sparkCount?: number;
  sparkSize?: number;
  sparkRadius?: number;
  duration?: number;
}

/**
 * ClickSpark wraps primary action buttons with copper spark particles on click.
 * Respects prefers-reduced-motion by disabling entirely.
 */
export function ClickSpark({
  children,
  sparkColor = "#D5894A",
  sparkCount = 6,
  sparkSize = 5,
  sparkRadius = 12,
  duration = 260,
}: ClickSparkProps) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    const el = containerRef.current;
    if (!el) return;

    const handler = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount;
        const spark = document.createElement("span");
        spark.style.cssText = `
          position:absolute;left:${x}px;top:${y}px;width:${sparkSize}px;height:${sparkSize}px;
          border-radius:50%;background:${sparkColor};pointer-events:none;z-index:99;
          transform:translate(-50%,-50%) translate(${Math.cos(angle)*sparkRadius}px,${Math.sin(angle)*sparkRadius}px);
          opacity:0.8;transition:all ${duration}ms ease-out;
        `;
        el.appendChild(spark);
        requestAnimationFrame(() => {
          spark.style.opacity = "0";
          spark.style.transform = `translate(-50%,-50%) translate(${Math.cos(angle)*sparkRadius*2}px,${Math.sin(angle)*sparkRadius*2}px) scale(0)`;
        });
        setTimeout(() => spark.remove(), duration + 50);
      }
    };
    el.addEventListener("click", handler);
    return () => el.removeEventListener("click", handler);
  }, [sparkColor, sparkCount, sparkSize, sparkRadius, duration]);

  return <span ref={containerRef} className="relative inline-flex overflow-visible">{children}</span>;
}
