import Link from "next/link"; import { notFound } from "next/navigation"; import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DisableButton } from "./disable-button";
import { ResetPasswordButton } from "./reset-button";
import { RoleSelect } from "./role-select";

interface Props { params: Promise<{ id: string }>; }

export default async function AdminStudentDetailPage({ params }: Props) {
  const supabase = await createClient();
  const { id } = await params;
  const { data: student } = await (supabase.from("students") as ReturnType<typeof supabase.from>).select("*, roles(slug, name), profiles(*)").eq("id", id).single() as unknown as { data: Record<string, unknown> | null };
  if (!student) notFound();

  return <div className="mx-auto max-w-3xl space-y-6">
    <Link href="/admin/students" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" strokeWidth={1.5} />返回学生列表</Link>
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div><h1 className="text-xl font-semibold">{student["name"] as string}</h1><p className="text-sm text-muted-foreground">学号 {student["student_id"] as string}</p></div>
          <Badge variant={(student["is_active"] as boolean) ? "success" : "destructive"}>{(student["is_active"] as boolean) ? "已激活" : "已禁用"}</Badge>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span>角色：{(student["roles"] as { name: string })?.name ?? "—"}</span>
          <span>密码：{(student["password_changed_at"] as string) ? "已修改" : "未修改（首次登录）"}</span>
          <span>最后登录：{(student["last_sign_in_at"] as string) ? new Date(student["last_sign_in_at"] as string).toLocaleDateString("zh-CN") : "从未"}</span>
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <DisableButton studentId={student["id"] as string} isActive={student["is_active"] as boolean} />
        <ResetPasswordButton studentId={student["id"] as string} />
        <RoleSelect studentId={student["id"] as string} currentRole={(student["roles"] as { slug: string })?.slug ?? "student"} />
      </CardContent>
    </Card>
  </div>;
}
