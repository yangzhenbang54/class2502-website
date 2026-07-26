import { Skeleton } from "@/components/ui/skeleton";

export default function ActivityDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Skeleton className="h-4 w-28" />
      <div className="space-y-4 rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm">
        <div className="flex justify-between"><Skeleton className="h-6 w-48" /><Skeleton className="h-5 w-16 rounded-full" /></div>
        <Skeleton className="h-4 w-64" />
        <Skeleton className="mt-4 h-20 w-full" />
        <div className="flex gap-3"><Skeleton className="h-10 w-28 rounded-[10px]" /><Skeleton className="h-10 w-16 rounded-[10px]" /></div>
        <Skeleton className="h-4 w-24" />
        <div className="flex gap-2">{[1,2,3].map((i)=><Skeleton key={i} className="h-8 w-16 rounded-full" />)}</div>
      </div>
    </div>
  );
}
