import { getCurrentUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          下午好{user?.name ? `，${user.name}` : ""}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          欢迎回到金工2502数字班级平台
        </p>
      </div>

      {/* Placeholder — TASK-006 will build the full dashboard */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {["今日课程", "本周通知", "本月活动", "最近文件"].map((label) => (
          <div
            key={label}
            className="flex flex-col gap-2 rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm"
          >
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {label}
            </p>
            <p className="text-2xl font-semibold tabular-nums">—</p>
          </div>
        ))}
      </div>
    </div>
  );
}
