export const dynamic = "force-dynamic";

import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { GraduationCap, Settings } from "lucide-react";
import { OptionWheel } from "@/components/layout/option-wheel";
import { DockNav } from "@/components/layout/dock-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { ParticlesBackground } from "@/components/layout/particles-background";
import { DashboardContent } from "@/components/motion/dashboard-content";
import { AmbientGlow } from "@/components/motion/ambient-glow";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen bg-[#070A10]">
      <aside className="hidden lg:flex lg:w-[248px] lg:flex-col bg-[#070A10] relative">
        <ParticlesBackground
          particleColors={["#D5894A", "#F3F5F8"]}
          particleCount={150}
          particleSpread={10}
          speed={0.08}
          alphaParticles={true}
          particleBaseSize={100}
          sizeRandomness={1}
          cameraDistance={20}
          disableRotation={false}
          className="absolute inset-0"
        />
        <div className="relative z-10 flex h-14 items-center gap-2.5 border-b border-white/[0.08] px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent/20">
            <GraduationCap className="h-4 w-4 text-accent" strokeWidth={1.5} />
          </div>
          <span className="text-sm font-semibold text-[#F3F5F8]">金工2502</span>
        </div>

        <div className="relative z-10 flex-1 overflow-hidden py-2">
          <OptionWheel />
        </div>

        {(user?.role === "admin") && (
          <div className="relative z-10 border-t border-white/[0.08] p-3">
            <Link href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-[#6F7A8C] transition-all hover:bg-white/[0.04] hover:text-[#F3F5F8]">
              <Settings className="h-4 w-4" strokeWidth={1.5} />
              后台管理
            </Link>
          </div>
        )}

        <div className="relative z-10 border-t border-white/[0.08] p-3">
          {user ? <UserMenu user={user} /> : (
            <div className="flex items-center gap-3 p-2">
              <div className="h-8 w-8 rounded-full bg-[#0C111A]/5" />
              <div className="text-sm text-[#6F7A8C]">未登录</div>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-[#0C111A]/60">
        <AmbientGlow />
        <div className="mx-auto max-w-[1400px] px-6 py-8 pb-24 lg:pb-8"><DashboardContent>{children}</DashboardContent></div>
      </main>

      <DockNav />
    </div>
  );
}
