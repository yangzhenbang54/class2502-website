"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { FilterPills } from "@/components/ui/filter-pills";
import { Search } from "lucide-react";

const CATS = [{v:"",l:"全部"},{v:"exam",l:"考试资料"},{v:"note",l:"笔记"},{v:"reference",l:"参考资料"},{v:"exercise",l:"习题"},{v:"other",l:"其他"}] as const;

export function ResourceFilters() {
  const r = useRouter(); const p = useSearchParams();
  const cat = p.get("category")??""; const q = p.get("q")??"";
  const upd = useCallback((k:string,v:string)=>{const x=new URLSearchParams(p.toString());if(v) x.set(k,v); else x.delete(k);x.delete("page");r.push(`/resources?${x.toString()}`);},[r,p]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <FilterPills
        ariaLabel="按资源类别筛选"
        id="resource-category-filter"
        items={CATS.map(({ v, l }) => ({ value: v, label: l }))}
        onValueChange={(value) => upd("category", value)}
        value={cat}
      />
      <div className="relative w-full sm:w-60"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} /><Input placeholder="搜索资源..." defaultValue={q} className="pl-9" onKeyDown={(e)=>{if(e.key==="Enter") upd("q",(e.target as HTMLInputElement).value);}} /></div>
    </div>
  );
}
