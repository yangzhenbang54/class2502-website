export const dynamic = "force-dynamic";

import Link from "next/link";
import { Settings } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { DesktopNav } from "@/components/layout/desktop-nav";
import { DockNav } from "@/components/layout/dock-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { DashboardContent } from "@/components/motion/dashboard-content";
import { ParticlesWrapper } from "@/components/layout/particles-wrapper";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen bg-[var(--dashboard-paper)]">
      <aside className="hidden lg:flex lg:w-[220px] lg:flex-col bg-[var(--dashboard-forest)] text-white">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--dashboard-amber)] text-[13px] font-bold text-[var(--dashboard-forest)]">
            2502
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide text-white">金工2502</p>
            <p className="text-xs text-white/60">数字班级空间</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <DesktopNav />
        </div>

        {user?.role === "admin" && (
          <div className="border-t border-white/10 p-3">
            <Link
              href="/admin"
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
              管理员入口
            </Link>
          </div>
        )}

        <div className="rounded-lg border-t border-white/10 p-3 focus-within:ring-2 focus-within:ring-[var(--dashboard-amber)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--dashboard-forest)] [&_button]:text-white [&_button]:hover:bg-white/10 [&_p]:text-white [&_p:last-child]:text-white/60">
          {user ? (
            <UserMenu user={user} tone="inverse" />
          ) : (
            <div className="flex items-center gap-3 p-2">
              <div className="h-8 w-8 rounded-full bg-white/10" />
              <div className="text-sm text-white/75">未登录</div>
            </div>
          )}
        </div>
      </aside>

      <main className="relative flex-1 overflow-y-auto bg-[var(--dashboard-paper)]">
        <ParticlesWrapper
          className="pointer-events-none absolute inset-0 z-0"
          particleColors={["#7da393", "#d99a46", "#1d2b26"]}
          particleCount={32}
          speed={0.025}
          alphaParticles
          particleBaseSize={24}
          moveParticlesOnHover={false}
          disableRotation
        />
        <div className="relative z-10 mx-auto max-w-[1400px] px-4 py-6 pb-24 sm:px-6 lg:px-10 lg:py-9 lg:pb-9">
          <DashboardContent>{children}</DashboardContent>
        </div>
      </main>

      <DockNav />
    </div>
  );
}
