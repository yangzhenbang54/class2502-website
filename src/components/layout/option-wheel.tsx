"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useReducedMotion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Bell, BookOpen, FileText, Users, Camera, Calendar, Folder } from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const ITEMS: NavItem[] = [
  { href: "/dashboard", label: "首页", icon: LayoutDashboard },
  { href: "/notices", label: "通知", icon: Bell },
  { href: "/courses", label: "课程", icon: BookOpen },
  { href: "/resources", label: "学习资源", icon: FileText },
  { href: "/members", label: "班级成员", icon: Users },
  { href: "/albums", label: "班级相册", icon: Camera },
  { href: "/activities", label: "活动", icon: Calendar },
  { href: "/files", label: "文件中心", icon: Folder },
];

const ITEM_HEIGHT = 44;
const VISIBLE_COUNT = 7;
const CONTAINER_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;

export function OptionWheel() {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef(0);
  const dragOffset = useRef(0);

  const currentIndex = ITEMS.findIndex(
    (item) => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
  );
  const activeIdx = currentIndex >= 0 ? currentIndex : 0;

  const totalHeight = ITEMS.length * ITEM_HEIGHT;
  const maxScroll = totalHeight - CONTAINER_HEIGHT;

  // Auto-center on active item
  useEffect(() => {
    const target = activeIdx * ITEM_HEIGHT - (CONTAINER_HEIGHT - ITEM_HEIGHT) / 2;
    setScrollOffset(Math.max(0, Math.min(target, maxScroll)));
  }, [activeIdx, maxScroll]);

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    setScrollOffset((prev) => Math.max(0, Math.min(prev + e.deltaY * 0.5, maxScroll)));
  }, [maxScroll]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    setIsDragging(true);
    dragStart.current = e.clientY;
    dragOffset.current = scrollOffset;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [scrollOffset]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return;
    const dy = dragStart.current - e.clientY;
    setScrollOffset(Math.max(0, Math.min(dragOffset.current + dy, maxScroll)));
  }, [isDragging, maxScroll]);

  const handlePointerUp = useCallback(() => setIsDragging(false), []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || reduce) return;
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [handleWheel, reduce]);

  const getItemStyle = (idx: number) => {
    const itemCenter = idx * ITEM_HEIGHT + ITEM_HEIGHT / 2;
    const viewCenter = scrollOffset + CONTAINER_HEIGHT / 2;
    const dist = Math.abs(itemCenter - viewCenter);
    const maxDist = CONTAINER_HEIGHT / 2;
    const t = Math.max(0, 1 - dist / maxDist);

    const opacity = 0.12 + t * 0.88;
    const scale = 0.8 + t * 0.2;
    const blur = reduce ? 0 : Math.max(0, (1 - t) * 1.25);

    return {
      opacity,
      transform: `scale(${scale})`,
      filter: `blur(${blur}px)`,
    };
  };

  return (
    <nav
      ref={containerRef}
      className="relative h-full select-none overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ height: CONTAINER_HEIGHT }}
      aria-label="主导航"
    >
      {/* Top fade mask */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 h-12 bg-gradient-to-b from-[#0F1620] to-transparent" />
      {/* Bottom fade mask */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-12 bg-gradient-to-b from-transparent to-[#0F1620]" />

      <div
        className="absolute left-0 right-0 transition-[transform] duration-500 ease-out"
        style={{
          transform: `translateY(${-scrollOffset}px)`,
          transitionDuration: isDragging ? "0ms" : "500ms",
        }}
      >
        {ITEMS.map((item, i) => {
          const isActive = i === activeIdx;
          const style = getItemStyle(i);

          return (
            <button
              key={item.href}
              onClick={() => { if (!isDragging) router.push(item.href); }}
              className="flex w-full items-center gap-3 px-5 text-left transition-colors"
              style={{
                height: ITEM_HEIGHT,
                opacity: style.opacity,
                transform: style.transform,
                filter: style.filter,
              }}
            >
              {/* Tick mark indicator */}
              <div
                className={`h-4 w-[3px] shrink-0 rounded-full transition-colors ${
                  isActive ? "bg-accent" : "bg-white/20"
                }`}
                style={{
                  width: isActive ? 3 : 2,
                  opacity: isActive ? 1 : style.opacity * 0.5,
                }}
              />
              <item.icon
                className={`h-4 w-4 shrink-0 ${isActive ? "text-accent" : "text-[#6F7A8C]"}`}
                strokeWidth={isActive ? 2 : 1.5}
              />
              <span
                className={`truncate text-[13px] font-medium ${
                  isActive ? "text-[#F3F5F8]" : "text-[#6F7A8C]"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
