"use client";

import { useRef, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { LayoutDashboard, Bell, BookOpen, CalendarDays, Ellipsis } from "lucide-react";
import Link from "next/link";

const ITEMS = [
  { href: "/dashboard", label: "首页", icon: LayoutDashboard },
  { href: "/notices", label: "通知", icon: Bell },
  { href: "/courses", label: "课表", icon: CalendarDays },
  { href: "/resources", label: "资源", icon: BookOpen },
  { href: "/members", label: "更多", icon: Ellipsis },
] as const;

const MAGNIFICATION = 50;
const DISTANCE = 110;

export function DockNav() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mouseX, setMouseX] = useState(0);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current || reduce) return;
    const rect = containerRef.current.getBoundingClientRect();
    setMouseX(e.clientX - rect.left);
  }, [reduce]);

  const handleMouseLeave = useCallback(() => setHoveredIdx(null), []);

  const getScale = (idx: number): number => {
    if (!containerRef.current || hoveredIdx === null || reduce) return 1;
    const rect = containerRef.current.getBoundingClientRect();
    const itemWidth = rect.width / ITEMS.length;
    const itemCenter = itemWidth * idx + itemWidth / 2;
    const dist = Math.abs(mouseX - itemCenter);
    if (dist > DISTANCE) return 1;
    return 1 + (MAGNIFICATION / 100) * (1 - dist / DISTANCE);
  };

  return (
    <nav
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="fixed bottom-3 left-1/2 z-50 -translate-x-1/2 lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 8px)" }}
      aria-label="移动端导航"
    >
      <div className="flex items-end gap-0.5 rounded-2xl border border-border bg-card/90 px-2 py-2 shadow-lg backdrop-blur-xl">
        {ITEMS.map((item, i) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          const scale = getScale(i);
          return (
            <motion.div
              key={item.href}
              animate={{ scale }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              onMouseEnter={() => setHoveredIdx(i)}
              className="flex flex-col items-center"
            >
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[10px] transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
                aria-label={item.label}
              >
                <item.icon className="h-5 w-5" strokeWidth={1.5} />
                <span>{item.label}</span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </nav>
  );
}
