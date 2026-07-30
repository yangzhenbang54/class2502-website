"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface MobileNavLinkProps {
  href: string;
  label: string;
  children: React.ReactNode;
}

export function MobileNavLink({ href, label, children }: MobileNavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center gap-0.5 text-xs transition-colors",
        isActive ? "text-primary" : "text-muted-foreground"
      )}
    >
      {children}
      <span>{label}</span>
    </Link>
  );
}
