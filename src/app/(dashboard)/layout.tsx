export const dynamic = "force-dynamic";

import { getCurrentUser } from "@/lib/auth";
import { GraduationCap, LayoutDashboard, Bell, BookOpen, FileText, Users, Camera, Calendar, Folder, Settings } from "lucide-react";
import { NavLink } from "@/components/layout/nav-link";
import { MobileNavLink } from "@/components/layout/mobile-nav-link";
import { UserMenu } from "@/components/layout/user-menu";

const NAV_ITEMS = [
  { href: "/dashboard", label: "首页", icon: LayoutDashboard },
  { href: "/notices", label: "通知", icon: Bell },
  { href: "/courses", label: "课程", icon: BookOpen },
  { href: "/resources", label: "学习资源", icon: FileText },
  { href: "/members", label: "班级成员", icon: Users },
  { href: "/albums", label: "班级相册", icon: Camera },
  { href: "/activities", label: "活动", icon: Calendar },
  { href: "/files", label: "文件中心", icon: Folder },
] as const;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen">
      {/* Sidebar — desktop only */}
      <aside className="hidden lg:flex lg:w-[240px] lg:flex-col lg:border-r lg:border-zinc-200 lg:bg-white">
        {/* Logo */}
        <div className="flex h-14 items-center gap-2.5 border-b border-zinc-100 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary/10">
            <GraduationCap className="h-4 w-4 text-primary" strokeWidth={1.5} />
          </div>
          <span className="text-sm font-semibold">金工2502</span>
        </div>

        {/* Navigation with active highlighting */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label}>
              <item.icon className="h-4 w-4" strokeWidth={1.5} />
            </NavLink>
          ))}
        </nav>

        {/* Admin link (role-gated) */}
        {(user?.role === "admin" || user?.role === "class_committee") && (
          <div className="border-t border-zinc-100 p-3">
            <NavLink href="/admin" label="后台管理">
              <Settings className="h-4 w-4" strokeWidth={1.5} />
            </NavLink>
          </div>
        )}

        {/* User area with dropdown */}
        <div className="border-t border-zinc-200 p-3">
          {user ? (
            <UserMenu user={user} />
          ) : (
            <div className="flex items-center gap-3 p-2">
              <div className="h-8 w-8 rounded-full bg-zinc-100" />
              <div className="text-sm text-muted-foreground">未登录</div>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-zinc-50">
        <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-zinc-200 bg-white px-2 lg:hidden">
        {NAV_ITEMS.slice(0, 5).map((item) => (
          <MobileNavLink key={item.href} href={item.href} label={item.label}>
            <item.icon className="h-5 w-5" strokeWidth={1.5} />
          </MobileNavLink>
        ))}
      </nav>

      {/* Mobile bottom padding */}
      <div className="h-16 lg:hidden" />
    </div>
  );
}
