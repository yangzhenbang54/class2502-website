"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "", label: "全部" },
  { value: "open", label: "报名中" },
  { value: "ongoing", label: "进行中" },
  { value: "ended", label: "已结束" },
  { value: "draft", label: "草稿" },
  { value: "cancelled", label: "已取消" },
] as const;

export function ActivityFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cur = searchParams.get("status") ?? "";
  const curQ = searchParams.get("q") ?? "";

  const update = useCallback((k: string, v: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (v) p.set(k, v); else p.delete(k);
    p.delete("page");
    router.push(`/activities?${p.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-1.5">
        {STATUS_OPTIONS.map((o) => (
          <button key={o.value} onClick={() => update("status", o.value)} className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${cur === o.value ? "bg-primary text-primary-foreground" : "bg-white/[0.04] text-[#A8B1C0] hover:bg-white/[0.06]"}`}>{o.label}</button>
        ))}
      </div>
      <div className="relative w-full sm:w-60">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
        <Input placeholder="搜索活动..." defaultValue={curQ} className="pl-9" onKeyDown={(e) => { if (e.key === "Enter") update("q", (e.target as HTMLInputElement).value); }} />
      </div>
    </div>
  );
}
