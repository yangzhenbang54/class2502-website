import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RestoreButton } from "./restore-button";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

const TABLES = ["courses", "notices", "resources", "activities", "albums", "files"] as const;

export default async function AdminTrashPage({ searchParams }: Props) {
  const supabase = await createClient();
  const raw = await searchParams;
  const filterTable = (raw["type"] as string) ?? "";

  const results = await Promise.all(TABLES.map(async (t) => {
    const { data } = await (supabase.from(t) as ReturnType<typeof supabase.from>).select("id, title, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }).limit(100) as unknown as { data: { id: string; title?: string; name?: string; deleted_at: string }[] | null };
    return { table: t, items: (data ?? []).filter(() => !filterTable || filterTable === t) as { id: string; title?: string; name?: string; deleted_at: string }[] };
  }));

  const allItems = results.flatMap((r) => r.items.map((i) => ({ ...i, table: r.table, label: (i["title"] || i["name"] || i["id"]) as string }))).sort((a, b) => new Date(b.deleted_at).getTime() - new Date(a.deleted_at).getTime());

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-semibold">回收站</h1><p className="mt-1 text-sm text-muted-foreground">已删除的项目可在此恢复或永久删除</p></div>
    <div className="flex gap-1.5">{[{v:"",l:"全部"},...TABLES.map((t)=>({v:t,l:t}))].map((o)=><a key={o.v} href={`/admin/trash?type=${o.v}`} className={`rounded-full px-3 py-1 text-xs font-medium ${filterTable===o.v?"bg-primary text-primary-foreground":"bg-zinc-100 text-zinc-600"}`}>{o.l}</a>)}</div>
    <div className="space-y-2">
      {allItems.map((item) => (
        <Card key={`${item.table}-${item.id}`}>
          <CardHeader className="pb-2"><CardTitle className="text-sm">{item.label}</CardTitle></CardHeader>
          <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{item.table} · 删除于 {new Date(item.deleted_at).toLocaleDateString("zh-CN")}</span>
            <RestoreButton table={item.table} id={item.id} />
          </CardContent>
        </Card>
      ))}
      {allItems.length === 0 && <p className="py-16 text-center text-muted-foreground">回收站为空</p>}
    </div>
  </div>;
}
