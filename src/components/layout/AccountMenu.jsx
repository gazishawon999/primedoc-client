"use client";

import Link from "next/link";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  UserRound,
} from "lucide-react";
import UserAvatar from "@/components/shared/UserAvatar";
import { DASHBOARD_NAV } from "@/components/dashboard/dashboard-config";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS, getRoleHomePath } from "@/lib/roles";
import { cn } from "@/lib/utils";

// Account dropdown navigation shared by the desktop menu and mobile panel.
// "Dashboard" is the role home; the remaining role-relevant links come from
// the dashboard sidebar config (excluding the home duplicate and Profile,
// which is rendered as its own "Profile Settings" entry).
export function getAccountNavigation(user) {
  const home = getRoleHomePath(user?.role);
  const roleLinks = (DASHBOARD_NAV[user?.role] || []).filter(
    (link) => !link.exact && link.href !== "/profile",
  );
  return { home, roleLinks };
}

export function AccountIdentity({ user, className }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <UserAvatar user={user} className="size-10" />
      <div className="min-w-0">
        <p className="truncate text-sm leading-tight font-semibold text-foreground">
          {user.name || user.email}
        </p>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        <Badge variant="secondary" className="mt-1">
          {ROLE_LABELS[user.role] || "Account"}
        </Badge>
      </div>
    </div>
  );
}

export default function AccountMenu({ user, signingOut, onSignOut }) {
  const { home, roleLinks } = getAccountNavigation(user);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open account menu"
        className="flex min-w-0 items-center gap-2.5 rounded-full p-1 pr-2 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <UserAvatar user={user} className="size-9" />
        <span className="hidden min-w-0 lg:block">
          <span className="block max-w-36 truncate text-sm leading-tight font-medium">
            {user.name || user.email}
          </span>
          <span className="mt-0.5 block max-w-36 truncate text-xs leading-tight text-muted-foreground">
            {ROLE_LABELS[user.role] || "Account"}
          </span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="p-2">
            <AccountIdentity user={user} />
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        {home ? (
          <DropdownMenuItem render={<Link href={home} />}>
            <LayoutDashboard aria-hidden="true" />
            Dashboard
          </DropdownMenuItem>
        ) : null}
        {roleLinks.map((link) => (
          <DropdownMenuItem key={link.href} render={<Link href={link.href} />}>
            <link.icon aria-hidden="true" />
            {link.label}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/profile" />}>
          <UserRound aria-hidden="true" />
          Profile Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={signingOut}
          onClick={onSignOut}
        >
          <LogOut aria-hidden="true" />
          {signingOut ? "Signing out…" : "Logout"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
