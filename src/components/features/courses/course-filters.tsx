"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { FilterPills } from "@/components/ui/filter-pills";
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
      params.delete("page");
      router.push(`/courses/list?${params.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <FilterPills
        ariaLabel="按上课日期筛选"
        id="course-day-filter"
        items={WEEKDAY_OPTIONS}
        onValueChange={(value) => updateParams("day", value)}
        value={currentDay}
      />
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
