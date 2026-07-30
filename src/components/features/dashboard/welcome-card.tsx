import type { CurrentUser } from "@/types/api";
import { AnimatedCard } from "@/components/ui/animated-card";

interface WelcomeCardProps { user: CurrentUser; }

export function WelcomeCard({ user }: WelcomeCardProps) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "上午好" : hour < 18 ? "下午好" : "晚上好";
  const roleLabel = user.role === "admin" ? "管理员" : user.role === "class_committee" ? "班委" : "同学";

  return (
    <AnimatedCard glowColor="rgba(59,130,246,0.08)" className="flex items-center justify-between p-6">
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary">{user.name.charAt(0)}</div>
        <div>
          <p className="text-base font-medium text-foreground">{greeting}，{user.name}</p>
          <p className="text-sm text-muted-foreground">学号 {user.studentId} · {roleLabel}</p>
        </div>
      </div>
      <div className="hidden text-sm text-muted-foreground sm:block">
        {new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
      </div>
    </AnimatedCard>
  );
}
