"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const ROLES = [{v:"",l:"全部"},{v:"student",l:"同学"},{v:"class_committee",l:"班委"},{v:"admin",l:"管理员"}] as const;

export function MemberFilters() {
  const r = useRouter(); const p = useSearchParams();
  const role = p.get("role")??""; const q = p.get("q")??"";
  const upd = useCallback((k:string,v:string)=>{const x=new URLSearchParams(p.toString());if(v)x.set(k,v);else x.delete(k);x.delete("page");r.push(`/members?${x.toString()}`);},[r,p]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-1.5">{ROLES.map(o=><button key={o.v} onClick={()=>upd("role",o.v)} className={`rounded-full px-3 py-1 text-xs font-medium ${role===o.v?"bg-primary text-primary-foreground":"bg-white/[0.04] text-[#A8B1C0] hover:bg-white/[0.06]"}`}>{o.l}</button>)}</div>
      <div className="relative w-full sm:w-60"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} /><Input placeholder="搜索姓名或学号..." defaultValue={q} className="pl-9" onKeyDown={(e)=>{if(e.key==="Enter")upd("q",(e.target as HTMLInputElement).value);}} /></div>
    </div>
  );
}
