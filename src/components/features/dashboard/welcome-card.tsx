import type { CurrentUser } from "@/types/api";

interface WelcomeCardProps {
  user: CurrentUser;
}

export function WelcomeCard({ user }: WelcomeCardProps) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "上午好" : hour < 18 ? "下午好" : "晚上好";

  const roleLabel =
    user.role === "admin" ? "管理员" : user.role === "class_committee" ? "班委" : "同学";

  return (
    <div className="flex items-center justify-between rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
          {user.name.charAt(0)}
        </div>
        <div>
          <p className="text-lg font-medium">
            {greeting}，{user.name}
          </p>
          <p className="text-sm text-muted-foreground">
            学号 {user.studentId} · {roleLabel}
          </p>
        </div>
      </div>
      <div className="hidden sm:block">
        <p className="text-xs text-muted-foreground">
          {new Date().toLocaleDateString("zh-CN", {
            year: "numeric",
            month: "long",
            day: "numeric",
            weekday: "long",
          })}
        </p>
      </div>
    </div>
  );
}
