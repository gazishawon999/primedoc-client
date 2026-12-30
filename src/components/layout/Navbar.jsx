"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut, Menu, Stethoscope, X } from "lucide-react";
import Container from "./Container";
import { authClient } from "@/lib/auth-client";
import { useAiChat } from "@/components/ai/AiChatWidget";
import { getRoleHomePath } from "@/lib/roles";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", href: "/", match: "exact" },
  { label: "Doctors", href: "/doctors", match: "prefix" },
  { label: "Departments", href: "/#departments", match: "none" },
  { label: "AI Assistant", href: "/ai-assistant", match: "prefix" },
  { label: "About", href: "/about", match: "prefix" },
  { label: "Contact", href: "/contact", match: "prefix" },
];

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="PrimeDoc home">
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Stethoscope className="size-5" aria-hidden="true" />
      </span>
      <span className="text-xl font-bold tracking-tight">
        Prime<span className="text-primary">Doc</span>
      </span>
    </Link>
  );
}

function getInitials(user) {
  const source = user?.name || user?.email || "?";
  return source
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";
}

function UserChip({ user }) {
  return (
    <Link
      href={getRoleHomePath(user.role) || "/"}
      aria-label="Open your dashboard"
      className="flex min-w-0 items-center gap-2.5 rounded-full transition-opacity hover:opacity-80"
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        {getInitials(user)}
      </span>
      <span className="hidden min-w-0 lg:block">
        <span className="block max-w-36 truncate text-sm leading-tight font-medium">
          {user.name || user.email}
        </span>
        <Badge variant="secondary" className="mt-0.5 capitalize">
          {user.role || "patient"}
        </Badge>
      </span>
    </Link>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { data: session, isPending } = authClient.useSession();
  const { openChat, isOpen: isChatOpen } = useAiChat();
  const user = session?.user;

  const isActive = (link) => {
    if (link.match === "exact") return pathname === link.href;
    if (link.match === "prefix") return pathname.startsWith(link.href);
    return false;
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    setSigningOut(false);
    setOpen(false);
    if (error) {
      toast.error(error.message || "Could not sign out. Please try again.");
      return;
    }
    toast.success("Signed out of PrimeDoc");
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4">
          <Logo />

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) =>
              link.label === "AI Assistant" ? (
                <button
                  key={link.label}
                  type="button"
                  onClick={openChat}
                  aria-expanded={isChatOpen}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isChatOpen || pathname === link.href
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {link.label}
                </button>
              ) : (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={isActive(link) ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive(link)
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              ),
            )}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {isPending ? (
              <>
                <span className="sr-only">Loading your account…</span>
                <div aria-hidden="true" className="h-9 w-40 animate-pulse rounded-lg bg-muted" />
              </>
            ) : user ? (
              <>
                <UserChip user={user} />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  disabled={signingOut}
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  {signingOut ? "Signing out…" : "Logout"}
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }))}>
                  Login
                </Link>
                <Link href="/register" className={cn(buttonVariants())}>
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <X className="size-6" aria-hidden="true" />
            ) : (
              <Menu className="size-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </Container>

      {open ? (
        <div id="mobile-nav" className="border-t md:hidden">
          <Container className="py-4">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {NAV_LINKS.map((link) =>
                link.label === "AI Assistant" ? (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      openChat();
                    }}
                    aria-expanded={isChatOpen}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-2.5 text-left text-base font-medium transition-colors",
                      isChatOpen || pathname === link.href
                        ? "bg-accent text-primary"
                        : "text-foreground hover:bg-accent",
                    )}
                  >
                    {link.label}
                  </button>
                ) : (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(link) ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-2.5 text-base font-medium transition-colors",
                      isActive(link)
                        ? "bg-accent text-primary"
                        : "text-foreground hover:bg-accent",
                    )}
                  >
                    {link.label}
                  </Link>
                ),
              )}
              <div className="mt-3 border-t pt-4">
                {isPending ? (
                  <div aria-hidden="true" className="h-11 animate-pulse rounded-lg bg-muted" />
                ) : user ? (
                  <div className="flex items-center gap-3">
                    <UserChip user={user} />
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={handleSignOut}
                      disabled={signingOut}
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      {signingOut ? "Signing out…" : "Logout"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setOpen(false)}
                      className={cn(buttonVariants(), "flex-1")}
                    >
                      Get Started
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
