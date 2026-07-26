import { Skeleton } from "@/components/ui/skeleton";

export default function CourseDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Skeleton className="h-4 w-28" />
      <div className="space-y-4 rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3"><Skeleton className="h-4 w-4 rounded-full" /><Skeleton className="h-6 w-48" /></div>
        <Skeleton className="h-4 w-64" />
        <Skeleton className="mt-4 h-20 w-full" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  );
}
