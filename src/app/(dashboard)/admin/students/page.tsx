import Link from "next/link"; import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function AdminStudentsPage({ searchParams }: Props) {
  const supabase = await createClient();
  const raw = await searchParams;
  const q = (raw["q"] as string) ?? "";
  const page = Math.max(1, Number(raw["page"]) || 1);
  const pageSize = 20; const from = (page-1)*pageSize; const to = from+pageSize-1;

  let query = supabase.from("students").select("id, student_id, name, is_active, password_changed_at, last_sign_in_at, created_at, roles(slug, name)", { count: "exact" }).order("student_id");
  if (q) query = query.or(`name.ilike.%${q}%,student_id.ilike.%${q}%`);
  const { data, count } = await query.range(from, to);
  const students = (data as Record<string, unknown>[] | null) ?? [];

  return <div className="space-y-6">
    <div className="flex items-center justify-between"><div><h1 className="text-2xl font-semibold">学生管理</h1><p className="mt-1 text-sm text-muted-foreground">共 {count ?? 0} 名学生</p></div><Button asChild><Link href="/admin/students/new"><Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} />新建学生</Link></Button></div>
    <div className="overflow-x-auto rounded-2xl border border-white/[0.06] bg-[#0C111A] shadow-sm">
      <table className="w-full text-sm">
        <thead className="border-b border-white/[0.06] bg-[#0F1620] text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <tr><th className="px-4 py-3 text-left">学号</th><th className="px-4 py-3 text-left">姓名</th><th className="px-4 py-3 text-left">角色</th><th className="px-4 py-3 text-left">状态</th><th className="px-4 py-3 text-left">密码</th><th className="px-4 py-3 text-left">最后登录</th></tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {students.map((s) => {
            const roles = s["roles"] as { slug: string; name: string } | null;
            return (
              <tr key={s["id"] as string} className="hover:bg-[#0F1620]/50">
                <td className="px-4 py-3 font-mono text-xs">{s["student_id"] as string}</td>
                <td className="px-4 py-3"><Link href={`/admin/students/${s["id"]}`} className="font-medium hover:text-primary">{s["name"] as string}</Link></td>
                <td className="px-4 py-3 text-xs">{roles?.name ?? "—"}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${s["is_active"] ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{s["is_active"] ? "激活" : "禁用"}</span></td>
                <td className="px-4 py-3 text-xs">{s["password_changed_at"] ? "已修改" : <span className="text-amber-600">未修改</span>}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{s["last_sign_in_at"] ? new Date(s["last_sign_in_at"] as string).toLocaleDateString("zh-CN") : "从未登录"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>;
}
