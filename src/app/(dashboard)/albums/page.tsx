import Link from "next/link";
import { Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAlbums } from "@/lib/queries/albums";
import { AlbumQuerySchema } from "@/lib/validations/albums";
import { AlbumList } from "@/components/features/albums/album-list";
import { Button } from "@/components/ui/button";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function AlbumsPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;
  const params = AlbumQuerySchema.parse({ page: raw["page"], pageSize: raw["pageSize"], q: raw["q"], activityId: raw["activityId"] });
  const { items, total } = await getAlbums(params);
  const canCreate = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-5 border-b border-[var(--dashboard-line)] pb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0">
          <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-[var(--dashboard-forest-soft)]">
            <span className="h-px w-7 bg-[var(--dashboard-amber)]" aria-hidden="true" />
            CLASS 2502 · ARCHIVE
          </p>
          <h1 className="mt-3 text-balance text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[0.98] tracking-[-0.05em] text-[var(--dashboard-forest)]">
            班级相册
          </h1>
          <p className="mt-2 text-sm text-[var(--dashboard-forest-soft)]">共 {total} 个相册</p>
        </div>

        {canCreate && (
          <Button asChild className="w-full shrink-0 sm:w-auto">
            <Link href="/albums/new">
              <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} />
              新建相册
            </Link>
          </Button>
        )}
      </header>
      <AlbumList albums={items} />
    </div>
  );
}
