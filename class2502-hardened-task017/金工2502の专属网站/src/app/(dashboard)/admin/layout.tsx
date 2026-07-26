import { requireRole } from "@/lib/auth";
import { notFound } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  try { await requireRole("admin"); } catch { notFound(); }
  return <>{children}</>;
}
