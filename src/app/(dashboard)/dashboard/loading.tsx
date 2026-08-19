import { Skeleton } from "@/components/ui/skeleton";

const stats = Array.from({ length: 4 });
const courseRows = Array.from({ length: 3 });
const noticeRows = Array.from({ length: 2 });

export default function DashboardLoading() {
  return (
    <div className="space-y-7">
      <header className="flex items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-px w-7 rounded-none bg-[var(--dashboard-amber)]" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="mt-3 h-12 w-[min(18rem,70vw)] sm:h-16" />
        </div>
        <Skeleton className="hidden h-4 w-40 sm:block" />
      </header>

      <section aria-label="首页统计加载中" className="grid grid-cols-2 border-y border-[var(--dashboard-line)] lg:grid-cols-4">
        {stats.map((_, index) => (
          <div
            key={index}
            className="space-y-3 border-r border-[var(--dashboard-line)] px-4 py-5 even:border-r-0 lg:even:border-r lg:last:border-r-0"
          >
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-12" />
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-x-12 gap-y-7 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.75fr)]">
        <section aria-label="今日课表加载中">
          <div className="flex items-center justify-between gap-4 border-b-2 border-[var(--dashboard-forest)] pb-3">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-4 w-14" />
          </div>
          <div>
            {courseRows.map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-[6.25rem_1.25rem_minmax(0,1fr)] gap-3 border-b border-[var(--dashboard-line)] px-2 py-4 sm:grid-cols-[7rem_1.5rem_minmax(0,1fr)_auto] sm:px-3"
              >
                <Skeleton className="mt-1 h-4 w-20" />
                <div className="flex justify-center pt-1">
                  <Skeleton className="h-3 w-3 rounded-full bg-[var(--dashboard-amber)]" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="hidden h-4 w-4 self-center sm:block" />
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-7">
          <section aria-label="最新通知加载中">
            <div className="border-b-2 border-[var(--dashboard-forest)] pb-3">
              <Skeleton className="h-5 w-20" />
            </div>
            <div>
              {noticeRows.map((_, index) => (
                <div key={index} className="flex items-center gap-3 border-b border-[var(--dashboard-line)] px-2 py-3 sm:px-3">
                  <Skeleton className="h-3.5 w-3.5 shrink-0 rounded-full bg-[var(--dashboard-amber)]" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-3 w-2/5" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section aria-label="临近活动加载中">
            <div className="border-b-2 border-[var(--dashboard-line)] pb-3">
              <Skeleton className="h-5 w-20" />
            </div>
            <div className="flex items-center gap-3 border-b border-[var(--dashboard-line)] px-2 py-3 sm:px-3">
              <Skeleton className="h-14 w-14 shrink-0 rounded-xl sm:h-16 sm:w-16" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
