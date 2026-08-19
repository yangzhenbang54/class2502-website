import { Skeleton } from "@/components/ui/skeleton";

const stats = Array.from({ length: 4 });
const courseRows = Array.from({ length: 3 });
const noticeRows = Array.from({ length: 2 });

export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite" className="motion-reduce:[&_*]:animate-none">
      <span className="sr-only">正在加载班级日刊</span>
      <div aria-hidden="true">
        <header className="flex flex-col gap-5 border-b border-[var(--dashboard-line)] pb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
          <div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-px w-7 rounded-none bg-[var(--dashboard-amber)]" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="mt-3 h-[clamp(2rem,5vw,4.5rem)] w-[min(28rem,82vw)]" />
          </div>
          <div className="hidden shrink-0 items-center gap-3 sm:flex" aria-hidden="true">
            <Skeleton className="h-4 w-4 rounded-full bg-[var(--dashboard-amber)]" />
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-4 w-px rounded-none bg-[var(--dashboard-line)]" />
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-4 w-16" />
          </div>
        </header>

        <section aria-label="首页统计加载中" className="grid grid-cols-2 border-y border-[var(--dashboard-line)] lg:grid-cols-4">
          {stats.map((_, index) => (
            <div
              key={index}
              className="flex min-w-0 items-center gap-3 border-r border-[var(--dashboard-line)] px-4 py-5 even:border-r-0 lg:even:border-r lg:last:border-r-0"
            >
              <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-7 w-12" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          ))}
        </section>

        <div className="mt-7 grid grid-cols-1 gap-x-12 gap-y-7 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.75fr)]">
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
                  <div className="relative flex justify-center" aria-hidden="true">
                    <Skeleton className="relative z-10 mt-1.5 h-3 w-3 rounded-full border-2 border-[var(--dashboard-paper)] bg-[var(--dashboard-amber)]" />
                    {index < courseRows.length - 1 && (
                      <span className="absolute bottom-[-1.1rem] top-5 w-px bg-[var(--dashboard-line)]" />
                    )}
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
            <div className="mt-2 grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 rounded-[14px] border border-[var(--dashboard-line)] bg-white/45 p-4 backdrop-blur-md sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:p-5">
              <div className="flex h-14 w-14 flex-col items-center justify-center rounded-xl border border-[var(--dashboard-line)] bg-[var(--dashboard-paper)] sm:h-16 sm:w-16">
                <Skeleton className="h-5 w-6" />
                <Skeleton className="mt-2 h-2.5 w-7" />
              </div>
              <div className="min-w-0 self-center">
                <div className="flex items-start justify-between gap-3">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-5 w-10 rounded-full" />
                </div>
                <Skeleton className="mt-2 h-3 w-1/2" />
                <Skeleton className="mt-1 h-3 w-2/3" />
              </div>
            </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
