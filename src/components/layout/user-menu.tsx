"use client";

import Link from "next/link";
import { User, KeyRound, LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout } from "@/lib/actions/auth";
import type { CurrentUser } from "@/types/api";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  user: CurrentUser;
  tone?: "default" | "inverse";
}

export function UserMenu({ user, tone = "default" }: UserMenuProps) {
  const inverse = tone === "inverse";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-3 rounded-[10px] p-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          inverse
            ? "bg-white/[.07] hover:bg-white/10 focus-visible:ring-[var(--dashboard-amber)] focus-visible:ring-offset-[var(--dashboard-forest)]"
            : "hover:bg-muted"
        )}
      >
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium",
            inverse ? "bg-[var(--dashboard-paper)] text-[var(--dashboard-forest)]" : "bg-primary/10 text-primary"
          )}
        >
          {user.name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-sm font-medium", inverse ? "text-white" : "text-foreground")}>{user.name}</p>
          <p className={cn("truncate text-xs", inverse ? "text-white/60" : "text-muted-foreground")}>{user.studentId}</p>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-56">
        <div className="px-2 py-1.5">
          <p className="text-sm font-medium">{user.name}</p>
          <p className="text-xs text-muted-foreground">{user.roleName}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile" className="cursor-pointer">
            <User className="mr-2 h-4 w-4" strokeWidth={1.5} />
            个人资料
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile/change-password" className="cursor-pointer">
            <KeyRound className="mr-2 h-4 w-4" strokeWidth={1.5} />
            修改密码
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer text-destructive focus:text-destructive"
          onClick={async () => {
            await logout();
          }}
        >
          <LogOut className="mr-2 h-4 w-4" strokeWidth={1.5} />
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
