"use client";

import { usePathname } from "next/navigation";
import { PageTransition } from "@/components/motion/page-transition";
import type { ReactNode } from "react";

/**
 * DashboardContent — 客户端包装器
 * 为 Dashboard 区的每个子页面提供 AnimatePresence 页面切换。
 */
export function DashboardContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return <PageTransition routeKey={pathname}>{children}</PageTransition>;
}
