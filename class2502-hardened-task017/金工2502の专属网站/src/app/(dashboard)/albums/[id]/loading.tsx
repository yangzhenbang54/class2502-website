import { Skeleton } from "@/components/ui/skeleton";

export default function AlbumDetailLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-28" />
      <div className="space-y-4 rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm">
        <div className="flex justify-between"><Skeleton className="h-6 w-48" /><div className="flex gap-2"><Skeleton className="h-9 w-24 rounded-[10px]" /><Skeleton className="h-9 w-16 rounded-[10px]" /></div></div>
        <Skeleton className="h-4 w-64" />
        <div className="grid grid-cols-3 gap-2 md:grid-cols-5">{Array.from({length:10}).map((_,i)=><Skeleton key={i} className="aspect-square rounded-xl" />)}</div>
      </div>
    </div>
  );
}
