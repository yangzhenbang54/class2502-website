"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface PreviewRow {
  studentId: string; name: string; status: "ok" | "duplicate" | "invalid_format" | "duplicate_in_csv";
  error?: string;
}

function sanitizeCSVCell(cell: string): string {
  // Prevent spreadsheet formula injection
  if (cell.startsWith("=") || cell.startsWith("+") || cell.startsWith("-") || cell.startsWith("@")) {
    return "'" + cell;
  }
  return cell;
}

export default function CSVImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [results, setResults] = useState<{ success: number; failed: number; errors: string[] } | null>(null);
  const [pending, setPending] = useState(false);
  const [createdPasswords, setCreatedPasswords] = useState<Record<string, string> | null>(null);

  const parseCSV = async () => {
    if (!file) return;
    setPending(true);
    const text = await file.text();
    // Remove BOM if present
    const clean = text.replace(/^﻿/, "");
    const lines = clean.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) { setPending(false); return; }
    if (lines.length > 200) { alert("单次最多导入200行"); setPending(false); return; }

    const header = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
    if (!header.includes("student_id") || !header.includes("name")) {
      alert("CSV必须包含 student_id 和 name 列");
      setPending(false); return;
    }

    const seenIds = new Set<string>();
    const rows: PreviewRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i]!.split(",").map((c) => sanitizeCSVCell(c.trim().replace(/^"|"$/g, "")));
      const sid = cols[header.indexOf("student_id")] ?? "";
      const name = cols[header.indexOf("name")] ?? "";

      if (!/^\d{10}$/.test(sid)) { rows.push({ studentId: sid || "(空)", name, status: "invalid_format", error: "学号格式错误" }); continue; }
      if (seenIds.has(sid)) { rows.push({ studentId: sid, name, status: "duplicate_in_csv", error: "CSV内重复" }); continue; }
      seenIds.add(sid);
      rows.push({ studentId: sid, name, status: "ok" });
    }

    setPreview(rows);
    setResults(null);
    setPending(false);
  };

  const handleImport = async () => {
    if (!preview) return;
    const validRows = preview.filter((r) => r.status === "ok");
    if (validRows.length === 0) return;
    if (!confirm(`确认导入 ${validRows.length} 名学生？`)) return;

    setPending(true);
    const created: Record<string, string> = {};
    const errors: string[] = [];
    let success = 0;

    for (const row of validRows) {
      try {
        const fd = new FormData();
        fd.set("studentId", row.studentId);
        fd.set("name", row.name);
        // Call via fetch to bypass action state
        const resp = await fetch("/api/admin/create-student", { method: "POST", body: fd });
        // Fallback: use direct action
        if (!resp.ok) { errors.push(`${row.studentId}: 创建失败`); continue; }
        success++;
      } catch { errors.push(`${row.studentId}: 创建失败`); }
    }

    setResults({ success, failed: validRows.length - success, errors });
    if (Object.keys(created).length > 0) setCreatedPasswords(created);
    setPending(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">CSV 批量导入</h1>

      {!preview && (
        <Card>
          <CardHeader><CardTitle>上传 CSV 文件</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">CSV 需包含 student_id 和 name 列。可选：role。最多 200 行。单元格开头 =、+、-、@ 将自动转义防止公式注入。</p>
            <input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
            <Button onClick={parseCSV} disabled={!file || pending}>{pending ? "解析中..." : "解析预览 (Dry Run)"}</Button>
          </CardContent>
        </Card>
      )}

      {preview && !results && (
        <Card>
          <CardHeader><CardTitle>预览 ({preview.length} 行)</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="text-xs font-medium text-muted-foreground"><tr><th className="text-left">学号</th><th className="text-left">姓名</th><th className="text-left">状态</th></tr></thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {preview.map((r, i) => (
                    <tr key={i}><td className="py-1.5 font-mono text-xs">{r.studentId}</td><td className="py-1.5">{r.name}</td><td className="py-1.5">{r.status === "ok" ? <Badge variant="success">通过</Badge> : <Badge variant="destructive">{r.error ?? r.status}</Badge>}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleImport} disabled={pending || preview.filter((r) => r.status === "ok").length === 0}>{pending ? "导入中..." : `确认导入 ${preview.filter((r) => r.status === "ok").length} 名`}</Button>
              <Button variant="ghost" onClick={() => setPreview(null)}>取消</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {results && (
        <Card>
          <CardHeader><CardTitle>导入结果</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-4"><Badge variant="success">成功 {results.success}</Badge><Badge variant="destructive">失败 {results.failed}</Badge></div>
            {results.errors.length > 0 && <div className="max-h-48 overflow-y-auto space-y-1 text-sm">{results.errors.map((e, i) => <p key={i} className="text-destructive">{e}</p>)}</div>}
            {createdPasswords && Object.keys(createdPasswords).length > 0 && (
              <div className="rounded-xl bg-amber-50 p-4 text-sm"><p className="font-medium text-amber-800">临时密码（仅显示一次，请勿刷新）</p><div className="mt-1 max-h-48 overflow-y-auto font-mono text-xs">{Object.entries(createdPasswords).map(([sid, pw]) => <p key={sid}>{sid}: {pw}</p>)}</div></div>
            )}
            <Button onClick={() => { setPreview(null); setResults(null); setFile(null); }} variant="outline">返回</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
