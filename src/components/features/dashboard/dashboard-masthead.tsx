import { MapPin } from "lucide-react";

interface DashboardMastheadProps {
  now?: Date;
}

export function DashboardMasthead({ now = new Date() }: DashboardMastheadProps) {
  const weekday = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    weekday: "long",
  }).format(now);
  const date = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "long",
    day: "numeric",
  }).format(now);

  return (
    <header className="flex flex-col gap-5 border-b border-[var(--dashboard-line)] pb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
      <div>
        <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-[var(--dashboard-forest-soft)]">
          <span className="h-px w-7 bg-[var(--dashboard-amber)]" aria-hidden="true" />
          CLASS 2502 · DAILY BOARD
        </p>
        <h1 className="mt-3 text-balance text-[clamp(2rem,5vw,4.5rem)] font-semibold leading-[0.98] tracking-[-0.055em] text-[var(--dashboard-forest)]">
          今天，在梅西学院
        </h1>
      </div>

      <div className="hidden shrink-0 items-center gap-3 text-sm text-[var(--dashboard-forest-soft)] sm:flex">
        <MapPin className="h-4 w-4 text-[var(--dashboard-amber)]" aria-hidden="true" strokeWidth={1.75} />
        <span>南京</span>
        <span className="h-4 w-px bg-[var(--dashboard-line)]" aria-hidden="true" />
        <span>{weekday}</span>
        <span className="text-[var(--dashboard-forest)]">{date}</span>
      </div>
    </header>
  );
}
