"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Stethoscope,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import Container from "./Container";
import AccountMenu, {
  AccountIdentity,
  getAccountNavigation,
} from "./AccountMenu";
import { authClient } from "@/lib/auth-client";
import {
  consumeLogoutToast,
  flashLogoutToast,
  navigateHomeAfterSignOut,
} from "@/lib/logout";
import { useAiChat } from "@/components/ai/AiChatWidget";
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

const MOBILE_ACCOUNT_LINK_CLASS =
  "inline-flex items-center gap-2 rounded-md px-3 py-2.5 text-base font-medium transition-colors";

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

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const { data: session, isPending } = authClient.useSession();
  const { openChat, isOpen: isChatOpen } = useAiChat();
  const user = session?.user;
  const accountNav = user ? getAccountNavigation(user) : null;

  const isActive = (link) => {
    if (link.match === "exact") return pathname === link.href;
    if (link.match === "prefix") return pathname.startsWith(link.href);
    return false;
  };

  const isAccountLinkActive = (href) =>
    !href.includes("#") && pathname === href;

  // After a full-page sign-out navigation back to "/", show the confirmation
  // toast once the home page mounts.
  useEffect(() => {
    const message = consumeLogoutToast();
    if (message) toast.success(message);
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    setSigningOut(false);
    setOpen(false);
    if (error) {
      toast.error(error.message || "Could not sign out. Please try again.");
      return;
    }
    flashLogoutToast();
    navigateHomeAfterSignOut();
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
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="size-5" aria-hidden="true" />
              ) : (
                <Moon className="size-5" aria-hidden="true" />
              )}
            </button>
            {isPending ? (
              <>
                <span className="sr-only">Loading your account…</span>
                <div aria-hidden="true" className="h-9 w-40 animate-pulse rounded-lg bg-muted" />
              </>
            ) : user ? (
              <AccountMenu
                user={user}
                signingOut={signingOut}
                onSignOut={handleSignOut}
              />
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
                  <div className="space-y-3">
                    <div className="rounded-xl border bg-card p-3">
                      <AccountIdentity user={user} />
                    </div>
                    <nav aria-label="Account" className="flex flex-col gap-1">
                      {accountNav?.home ? (
                        <Link
                          href={accountNav.home}
                          onClick={() => setOpen(false)}
                          className={cn(
                            MOBILE_ACCOUNT_LINK_CLASS,
                            isAccountLinkActive(accountNav.home)
                              ? "bg-accent text-primary"
                              : "text-foreground hover:bg-accent",
                          )}
                        >
                          <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                          Dashboard
                        </Link>
                      ) : null}
                      {accountNav?.roleLinks.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            MOBILE_ACCOUNT_LINK_CLASS,
                            isAccountLinkActive(link.href)
                              ? "bg-accent text-primary"
                              : "text-foreground hover:bg-accent",
                          )}
                        >
                          <link.icon className="size-4 shrink-0" aria-hidden="true" />
                          {link.label}
                        </Link>
                      ))}
                      <Link
                        href="/profile"
                        onClick={() => setOpen(false)}
                        className={cn(
                          MOBILE_ACCOUNT_LINK_CLASS,
                          isAccountLinkActive("/profile")
                            ? "bg-accent text-primary"
                            : "text-foreground hover:bg-accent",
                        )}
                      >
                        <UserRound className="size-4 shrink-0" aria-hidden="true" />
                        Profile Settings
                      </Link>
                    </nav>
                    <Button
                      variant="outline"
                      className="w-full"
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
