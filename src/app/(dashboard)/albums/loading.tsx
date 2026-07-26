import { Skeleton } from "@/components/ui/skeleton";

export default function AlbumsLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><Skeleton className="h-7 w-32" /><Skeleton className="mt-1 h-4 w-20" /></div><Skeleton className="h-10 w-28 rounded-[10px]" /></div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{Array.from({length:8}).map((_,i)=><div key={i} className="overflow-hidden rounded-2xl border border-zinc-100 bg-white shadow-sm"><Skeleton className="h-40 w-full" /><div className="space-y-2 p-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-16" /></div></div>)}</div>
    </div>
  );
}
