import { Skeleton } from "@/components/ui/skeleton";

export default function FilesLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><Skeleton className="h-7 w-32" /><Skeleton className="mt-1 h-4 w-20" /></div>
        <Skeleton className="h-10 w-28 rounded-[10px]" />
      </div>
      <Skeleton className="h-10 w-full rounded-[10px]" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-zinc-100 bg-white p-4 shadow-sm">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}
