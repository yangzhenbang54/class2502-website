import Link from "next/link";
import { getAdminStats } from "@/lib/queries/admin-dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, UserX, Shield, BookOpen, Bell, Calendar, Folder, Trash2 } from "lucide-react";

export default async function AdminDashboardPage() {
  const stats = await getAdminStats();
  return <div className="space-y-6">
    <h1 className="text-2xl font-semibold">管理后台</h1>
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {[{l:"学生总数",v:stats.totalStudents,i:Users},{l:"已激活",v:stats.activeStudents,i:UserCheck},{l:"已禁用",v:stats.inactiveStudents,i:UserX},{l:"班委",v:stats.committeeCount,i:Shield},{l:"管理员",v:stats.adminCount,i:Shield},{l:"课程",v:stats.courseCount,i:BookOpen},{l:"通知",v:stats.noticeCount,i:Bell},{l:"活动",v:stats.activityCount,i:Calendar},{l:"文件",v:stats.fileCount,i:Folder},{l:"回收站",v:stats.trashCount,i:Trash2}].map(s=>
        <Card key={s.l}><CardHeader className="pb-2"><CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider"><s.i className="mr-1.5 inline h-3.5 w-3.5" strokeWidth={1.5} />{s.l}</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">{s.v}</p></CardContent></Card>
      )}
    </div>
    <div className="flex flex-wrap gap-3">
      <Link href="/admin/students" className="rounded-2xl border border-white/[0.06] bg-[#0C111A] p-4 text-sm font-medium shadow-sm hover:shadow-md">学生管理 →</Link>
      <Link href="/admin/trash" className="rounded-2xl border border-white/[0.06] bg-[#0C111A] p-4 text-sm font-medium shadow-sm hover:shadow-md">回收站 →</Link>
    </div>
  </div>;
}
