"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props { page: number; totalPages: number; total: number; }

export function ResourcePagination({ page, totalPages, total }: Props) {
  const r = useRouter(); const p = useSearchParams();
  if (totalPages <= 1) return null;
  const go = (n:number)=>{const x=new URLSearchParams(p.toString());x.set("page",String(n));r.push(`/resources?${x.toString()}`);};
  return <div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">共 {total} 个资源</p><div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={page<=1} onClick={()=>go(page-1)}><ChevronLeft className="h-4 w-4" strokeWidth={1.5} /></Button><span className="text-sm tabular-nums">{page}/{totalPages}</span><Button variant="outline" size="sm" disabled={page>=totalPages} onClick={()=>go(page+1)}><ChevronRight className="h-4 w-4" strokeWidth={1.5} /></Button></div></div>;
}
