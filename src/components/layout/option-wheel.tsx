"use client";

import { useRouter, usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Bell, BookOpen, FileText, Users, Camera, Calendar, Folder } from "lucide-react";

interface NavItem { href: string; label: string; icon: LucideIcon; }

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

export function OptionWheel() {
  const router = useRouter();
  const pathname = usePathname();

  const currentIndex = ITEMS.findIndex(
    (item) => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
  );
  const activeIdx = currentIndex >= 0 ? currentIndex : 0;

  return (
    /* Key: fills the flex-1 parent without a fixed pixel height. */
    <nav
      className="flex h-full min-h-0 w-full flex-col"
      aria-label="主导航"
    >
      {ITEMS.map((item, i) => {
        const isActive = i === activeIdx;

        return (
          /* Key: every item shares the available vertical space. */
          <button
            key={item.href}
            onClick={() => router.push(item.href)}
            className={`flex min-h-0 flex-1 items-center gap-4 px-6 text-left transition-all duration-500 ${
              isActive
                ? "font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            }`}
            style={isActive ? {
              background: "linear-gradient(90deg, rgba(71,186,154,0.12) 0%, rgba(71,186,154,0.04) 40%, transparent 100%)",
            } : undefined}
          >
            <item.icon
              className={`h-5 w-5 shrink-0 transition-all duration-500 ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
              strokeWidth={isActive ? 2 : 1.5}
            />
            <span className="truncate text-[15px]">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
