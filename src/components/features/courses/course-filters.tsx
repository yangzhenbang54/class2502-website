"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { WEEKDAY_OPTIONS } from "@/lib/course-schedule";

export function CourseFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentQ = searchParams.get("q") ?? "";
  const currentDay = searchParams.get("day") ?? "";

  const updateParams = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`/courses?${params.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-1.5">
        {WEEKDAY_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => updateParams("day", opt.value)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              currentDay === opt.value
                ? "bg-primary text-primary-foreground"
                : "bg-white/[0.04] text-[#A8B1C0] hover:bg-white/[0.06]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="relative w-full sm:w-60">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
        <Input
          placeholder="搜索课程或教师..."
          defaultValue={currentQ}
          className="pl-9"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              updateParams("q", (e.target as HTMLInputElement).value);
            }
          }}
        />
      </div>
    </div>
  );
}
