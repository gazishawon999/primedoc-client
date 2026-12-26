import Link from "next/link";
import { Mail, MapPin, Stethoscope } from "lucide-react";
import Container from "./Container";
import CopyrightYear from "./CopyrightYear";

const EXPLORE_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find a Doctor", href: "/doctors" },
  { label: "Departments", href: "/#departments" },
  { label: "How PrimeDoc Works", href: "/#how-it-works" },
];

const COMPANY_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Login", href: "/login" },
  { label: "Get Started", href: "/register" },
];

function FooterColumn({ title, links }) {
  return (
    <nav aria-label={title}>
      <h3 className="text-sm font-semibold tracking-wide text-foreground uppercase">
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  return (
    <footer className="border-t bg-muted/40">
      <Container className="py-12 sm:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5" aria-label="PrimeDoc home">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Stethoscope className="size-5" aria-hidden="true" />
              </span>
              <span className="text-xl font-bold tracking-tight">
                Prime<span className="text-primary">Doc</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              PrimeDoc helps you discover trusted specialists, compare clear
              consultation fees, and book appointments in a few simple steps.
            </p>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-muted-foreground">
              PrimeDoc does not provide medical advice and cannot replace
              emergency care. In an emergency, contact your local emergency
              services immediately.
            </p>
          </div>

          <FooterColumn title="Explore" links={EXPLORE_LINKS} />
          <FooterColumn title="Company" links={COMPANY_LINKS} />

          <div>
            <h3 className="text-sm font-semibold tracking-wide text-foreground uppercase">
              Contact
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li>
                <a
                  href="mailto:support@primedoc.com"
                  className="inline-flex items-center gap-2 transition-colors hover:text-primary"
                >
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  support@primedoc.com
                </a>
              </li>
              <li className="inline-flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  PrimeDoc Support
                  <br />
                  Dhaka, Bangladesh
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t pt-6 text-sm text-muted-foreground sm:flex-row">
          <p>© <CopyrightYear /> PrimeDoc. All rights reserved.</p>
          <p>Care, booked with confidence.</p>
        </div>
      </Container>
    </footer>
  );
}
