"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShieldAlert } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { getRoleHomePath, isKnownRole } from "@/lib/roles";
import DashboardShell from "./DashboardShell";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl lg:flex" aria-busy="true">
      <span className="sr-only">Loading your dashboard…</span>
      <div aria-hidden="true" className="w-full shrink-0 p-4 sm:p-6 lg:w-72 lg:border-r">
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
        <div className="mt-3 hidden space-y-2 lg:block">
          <div className="h-10 animate-pulse rounded-lg bg-muted" />
          <div className="h-10 animate-pulse rounded-lg bg-muted" />
          <div className="h-10 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
      <div aria-hidden="true" className="flex-1 space-y-4 p-4 sm:p-6 lg:p-8">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-muted" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-32 animate-pulse rounded-2xl bg-muted" />
          <div className="h-32 animate-pulse rounded-2xl bg-muted" />
          <div className="h-32 animate-pulse rounded-2xl bg-muted" />
        </div>
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}

// Client-side route guard for App Router dashboards. While the session is
// pending (or a redirect is in flight) only a skeleton renders — protected
// content is never shown before authentication resolves. This is a UX
// gate only; backend APIs independently enforce auth (401) and roles (403).
export default function DashboardGuard({ allowedRoles, children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, isPending } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);

  const user = data?.user;
  const role = user?.role;
  const ownDashboardPath = getRoleHomePath(role);
  const rolesKey = allowedRoles.join(",");

  useEffect(() => {
    if (isPending) {
      return;
    }
    if (!user) {
      const callback = pathname || "/dashboard/patient";
      router.replace(`/login?callbackUrl=${encodeURIComponent(callback)}`);
      return;
    }
    if (!isKnownRole(role)) {
      return; // Rendered as an access-denied state below (no redirect loop).
    }
    const allowed = rolesKey.split(",").filter(Boolean);
    if (!allowed.includes(role)) {
      router.replace(ownDashboardPath);
    }
  }, [isPending, user, role, pathname, rolesKey, ownDashboardPath, router]);

  if (isPending || !user) {
    return <DashboardSkeleton />;
  }

  if (!isKnownRole(role)) {
    const handleSignOut = async () => {
      setSigningOut(true);
      const { error } = await authClient.signOut();
      setSigningOut(false);
      if (error) {
        toast.error(error.message || "Could not sign out. Please try again.");
        return;
      }
      toast.success("Signed out of PrimeDoc");
      router.push("/login");
      router.refresh();
    };

    return (
      <section className="px-4 py-16 sm:py-24">
        <div className="mx-auto max-w-md text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
            <ShieldAlert className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-2xl font-bold tracking-tight">
            Dashboard unavailable
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Your account does not have a recognized PrimeDoc role, so no
            dashboard is available for it. Please sign out and contact support
            if you believe this is a mistake.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={handleSignOut} disabled={signingOut}>
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
            <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
              Back to home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!allowedRoles.includes(role)) {
    return <DashboardSkeleton />;
  }

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
