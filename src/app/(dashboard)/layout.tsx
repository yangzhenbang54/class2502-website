export const dynamic = "force-dynamic";

import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { GraduationCap, Settings } from "lucide-react";
import { OptionWheel } from "@/components/layout/option-wheel";
import { DockNav } from "@/components/layout/dock-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { DashboardContent } from "@/components/motion/dashboard-content";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  // Key: give the flex column a definite viewport height for h-full inheritance.
  return (
    <div className="flex h-[100dvh] min-h-0 bg-background">
      {/* Sidebar — 暖白轻量胶囊导航 */}
      <aside className="hidden h-full lg:flex lg:w-[248px] lg:flex-col border-r border-border bg-card/60">
        <div className="flex h-14 items-center gap-2.5 border-b border-border px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
            <GraduationCap className="h-4 w-4 text-primary" strokeWidth={1.5} />
          </div>
          <span className="text-sm font-semibold text-foreground">金工2502</span>
        </div>

        {/* Key: establishes the flexible height boundary for the navigation. */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <OptionWheel />
        </div>

        {(user?.role === "admin") && (
          <div className="border-t border-border p-3">
            <Link href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground">
              <Settings className="h-4 w-4" strokeWidth={1.5} />
              后台管理
            </Link>
          </div>
        )}

        <div className="border-t border-border p-3">
          {user ? <UserMenu user={user} /> : (
            <div className="flex items-center gap-3 p-2">
              <div className="h-8 w-8 rounded-full bg-muted" />
              <div className="text-sm text-muted-foreground">未登录</div>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="mx-auto max-w-[1400px] px-6 py-8 pb-24 lg:pb-8">
          <DashboardContent>{children}</DashboardContent>
        </div>
      </main>

      <DockNav />
    </div>
  );
}
