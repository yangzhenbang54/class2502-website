"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface MobileNavLinkProps {
  href: string;
  label: string;
  icon: LucideIcon;
}

export function MobileNavLink({ href, label, icon: Icon }: MobileNavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center gap-0.5 text-xs transition-colors",
        isActive ? "text-primary" : "text-zinc-500"
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.5} />
      <span>{label}</span>
    </Link>
  );
}
