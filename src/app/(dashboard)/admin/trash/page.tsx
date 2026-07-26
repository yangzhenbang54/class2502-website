import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RestoreButton } from "./restore-button";

const TABLES = ["courses", "notices", "resources", "activities", "albums", "files"] as const;

interface TrashItem {
  id: string;
  table: string;
  label: string;
  deleted_at: string;
}

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function AdminTrashPage({ searchParams }: Props) {
  const supabase = await createClient();
  const raw = await searchParams;
  const filterTable = (raw["type"] as string) ?? "";

  const [courses, notices, resources, activities, albums, files] = await Promise.all([
    supabase.from("courses").select("id, name, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }).limit(100),
    supabase.from("notices").select("id, title, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }).limit(100),
    supabase.from("resources").select("id, title, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }).limit(100),
    supabase.from("activities").select("id, title, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }).limit(100),
    supabase.from("albums").select("id, title, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }).limit(100),
    supabase.from("files").select("id, name, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }).limit(100),
  ]);

  const allItems: TrashItem[] = [];
  for (const item of (courses.data ?? [])) allItems.push({ id: item.id, table: "courses", label: item.name ?? item.id, deleted_at: item.deleted_at! });
  for (const item of (notices.data ?? [])) allItems.push({ id: item.id, table: "notices", label: item.title ?? item.id, deleted_at: item.deleted_at! });
  for (const item of (resources.data ?? [])) allItems.push({ id: item.id, table: "resources", label: item.title ?? item.id, deleted_at: item.deleted_at! });
  for (const item of (activities.data ?? [])) allItems.push({ id: item.id, table: "activities", label: item.title ?? item.id, deleted_at: item.deleted_at! });
  for (const item of (albums.data ?? [])) allItems.push({ id: item.id, table: "albums", label: item.title ?? item.id, deleted_at: item.deleted_at! });
  for (const item of (files.data ?? [])) allItems.push({ id: item.id, table: "files", label: item.name ?? item.id, deleted_at: item.deleted_at! });

  const filtered = filterTable ? allItems.filter((i) => i.table === filterTable) : allItems;
  filtered.sort((a, b) => new Date(b.deleted_at).getTime() - new Date(a.deleted_at).getTime());

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-semibold">回收站</h1><p className="mt-1 text-sm text-muted-foreground">已删除的项目可在此恢复或永久删除</p></div>
    <div className="flex gap-1.5">{[{v:"",l:"全部"},...TABLES.map((t)=>({v:t,l:t}))].map((o)=><a key={o.v} href={`/admin/trash?type=${o.v}`} className={`rounded-full px-3 py-1 text-xs font-medium ${filterTable===o.v?"bg-primary text-primary-foreground":"bg-white/[0.04] text-[#A8B1C0]"}`}>{o.l}</a>)}</div>
    <div className="space-y-2">
      {filtered.map((item) => (
        <Card key={`${item.table}-${item.id}`}>
          <CardHeader className="pb-2"><CardTitle className="text-sm">{item.label}</CardTitle></CardHeader>
          <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{item.table} · 删除于 {new Date(item.deleted_at).toLocaleDateString("zh-CN")}</span>
            <RestoreButton table={item.table} id={item.id} />
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="py-16 text-center text-muted-foreground">回收站为空</p>}
    </div>
  </div>;
}
