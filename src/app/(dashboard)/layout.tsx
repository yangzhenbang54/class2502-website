import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { GraduationCap, LayoutDashboard, Bell, BookOpen, FileText, Users, Camera, Calendar, Folder, Settings, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/actions/auth";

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

        {/* Navigation */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <item.icon className="h-4 w-4" strokeWidth={1.5} />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Admin link (role-gated) */}
        {(user?.role === "admin" || user?.role === "class_committee") && (
          <div className="border-t border-zinc-100 p-3">
            <Link
              href="/admin"
              className="flex items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
              后台管理
            </Link>
          </div>
        )}

        {/* User area */}
        <div className="border-t border-zinc-200 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium text-zinc-600">
              {user?.name?.charAt(0) ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium">{user?.name ?? "未登录"}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.studentId ?? ""}</p>
            </div>
            <form action={logout}>
              <Button variant="ghost" size="icon" className="h-8 w-8" title="退出登录">
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-zinc-50">
        <div className="mx-auto max-w-[1400px] px-6 py-8">{children}</div>
      </main>

      {/* Mobile bottom nav placeholder — TASK-006 */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-zinc-200 bg-white px-2 lg:hidden">
        {NAV_ITEMS.slice(0, 5).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center gap-0.5 text-xs text-zinc-500"
          >
            <item.icon className="h-5 w-5" strokeWidth={1.5} />
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
