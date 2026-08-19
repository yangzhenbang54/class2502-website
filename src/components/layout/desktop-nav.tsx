"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Folder,
  Images,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  { href: "/dashboard", label: "今日首页", icon: LayoutDashboard },
  { href: "/notices", label: "班级通知", icon: Bell },
  { href: "/courses", label: "课程表", icon: CalendarDays },
  { href: "/resources", label: "学习资源", icon: BookOpen },
  { href: "/members", label: "班级成员", icon: Users },
  { href: "/albums", label: "活动相册", icon: Images },
  { href: "/activities", label: "班级活动", icon: CalendarClock },
  { href: "/files", label: "文件中心", icon: Folder },
];

export function DesktopNav() {
  const pathname = usePathname();

  return (
    <nav className="px-3 py-4" aria-label="主导航">
      <ul className="space-y-1">
        {navigationItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                  isActive ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"
                )}
              >
                {isActive && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[var(--dashboard-amber)]" aria-hidden="true" />}
                <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
