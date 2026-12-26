"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ROLE_LABELS } from "@/lib/roles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DASHBOARD_NAV } from "./dashboard-config";
import { cn } from "@/lib/utils";

function getInitials(user) {
  const source = user?.name || user?.email || "?";
  return (
    source
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

function UserIdentity({ user, compact = false }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        {getInitials(user)}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm leading-tight font-semibold">
          {user.name || user.email}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {user.email}
        </span>
        {!compact ? (
          <Badge variant="secondary" className="mt-1 capitalize">
            {ROLE_LABELS[user.role] || user.role}
          </Badge>
        ) : null}
      </span>
    </div>
  );
}

export default function DashboardShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const links = DASHBOARD_NAV[user.role] || [];

  const handleSignOut = async () => {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    setSigningOut(false);
    if (error) {
      toast.error(error.message || "Could not sign out. Please try again.");
      return;
    }
    toast.success("Signed out of PrimeDoc");
    router.push("/");
    router.refresh();
  };

  const isActive = (link) =>
    link.exact ? pathname === link.href : pathname.startsWith(link.href.split("#")[0]) && link.href === pathname;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col lg:min-h-[calc(100vh-4rem)] lg:flex-row">
      <aside className="shrink-0 border-b bg-card/60 lg:sticky lg:top-16 lg:flex lg:w-72 lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:hidden">
          <UserIdentity user={user} compact />
          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Logout"
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{signingOut ? "Signing out…" : "Logout"}</span>
          </Button>
        </div>

        <div className="px-4 pb-4 sm:px-6 lg:flex lg:flex-1 lg:flex-col lg:p-6">
          <p className="hidden text-xs font-semibold tracking-widest text-muted-foreground uppercase lg:block">
            {ROLE_LABELS[user.role] || "Dashboard"}
          </p>
          <nav
            aria-label="Dashboard"
            className="flex gap-1 overflow-x-auto pb-1 lg:mt-4 lg:flex-col lg:overflow-visible lg:pb-0"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link) ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors lg:w-full",
                  isActive(link)
                    ? "bg-accent text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <link.icon className="size-4 shrink-0" aria-hidden="true" />
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-8 hidden border-t pt-5 lg:block">
            <UserIdentity user={user} />
            <Button
              variant="outline"
              className="mt-4 w-full"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut className="size-4" aria-hidden="true" />
              {signingOut ? "Signing out…" : "Logout"}
            </Button>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </section>
    </div>
  );
}
