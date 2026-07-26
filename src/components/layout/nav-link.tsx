"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface NavLinkProps {
  href: string;
  label: string;
  children: React.ReactNode;
}

export function NavLink({ href, label, children }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200",
        isActive
          ? "bg-accent/15 text-accent"
          : "text-[#A8B1C0] hover:bg-[#0C111A]/[0.04] hover:text-[#F3F5F8]"
      )}
    >
      {children}
      {label}
    </Link>
  );
}
