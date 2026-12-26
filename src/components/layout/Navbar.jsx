"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Stethoscope, X } from "lucide-react";
import Container from "./Container";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", href: "/", match: "exact" },
  { label: "Doctors", href: "/doctors", match: "prefix" },
  { label: "Departments", href: "/#departments", match: "none" },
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

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (link) => {
    if (link.match === "exact") return pathname === link.href;
    if (link.match === "prefix") return pathname.startsWith(link.href);
    return false;
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4">
          <Logo />

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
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
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }))}>
              Login
            </Link>
            <Link href="/register" className={cn(buttonVariants())}>
              Get Started
            </Link>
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
              {NAV_LINKS.map((link) => (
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
              ))}
              <div className="mt-3 flex gap-2 border-t pt-4">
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
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
