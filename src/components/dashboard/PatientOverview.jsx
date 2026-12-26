import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CreditCard,
  History,
} from "lucide-react";
import Reveal from "@/components/shared/Reveal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Patient dashboard overview. Appointment/payment APIs are not wired yet,
// so every section is an honest empty state — no invented records or stats.
const SUMMARY_CARDS = [
  {
    icon: CalendarClock,
    title: "Upcoming appointments",
    description: "Your next scheduled visits will appear here once you book.",
    href: "#upcoming",
    action: "View upcoming",
  },
  {
    icon: History,
    title: "Appointment history",
    description: "Completed and cancelled visits will be listed here.",
    href: "#history",
    action: "View history",
  },
  {
    icon: CreditCard,
    title: "Payment history",
    description: "Payments and downloadable receipts will appear here.",
    href: "#payments",
    action: "View payments",
  },
];

const SECTIONS = [
  {
    id: "upcoming",
    icon: CalendarClock,
    title: "Upcoming appointments",
    emptyTitle: "No upcoming appointments yet",
    emptyText:
      "When you book a consultation, it will show up here with the doctor, date, time, and visit type.",
    cta: { label: "Find a doctor", href: "/doctors" },
  },
  {
    id: "history",
    icon: History,
    title: "Appointment history",
    emptyTitle: "No visit history yet",
    emptyText:
      "Completed and cancelled appointments will be kept here so you can revisit past care details.",
    cta: { label: "Browse departments", href: "/#departments" },
  },
  {
    id: "payments",
    icon: CreditCard,
    title: "Payment history",
    emptyTitle: "No payments yet",
    emptyText:
      "Payments you make for appointments will be listed here, with receipts available once payment history launches.",
    cta: { label: "How PrimeDoc works", href: "/#how-it-works" },
  },
];

export default function PatientOverview() {
  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Patient dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Your care, organized
        </h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Your upcoming visits, past appointments, and payments will live here
          once booking opens in the next phase.
        </p>
      </Reveal>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {SUMMARY_CARDS.map((card, index) => (
          <Reveal key={card.title} delay={index * 0.08}>
            <div className="flex h-full flex-col rounded-2xl border bg-card p-5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
                <card.icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-semibold">{card.title}</h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                {card.description}
              </p>
              <a
                href={card.href}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
              >
                {card.action}
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-8 space-y-6">
        {SECTIONS.map((section, index) => (
          <Reveal key={section.id} delay={index * 0.05}>
            <section
              id={section.id}
              aria-label={section.title}
              className="scroll-mt-32 rounded-3xl border bg-card p-6 sm:p-8"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                  <section.icon className="size-5" aria-hidden="true" />
                </span>
                <h2 className="text-xl font-semibold">{section.title}</h2>
              </div>
              <div className="mt-8 rounded-2xl border border-dashed bg-muted/40 px-6 py-10 text-center">
                <p className="font-medium">{section.emptyTitle}</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {section.emptyText}
                </p>
                <Link
                  href={section.cta.href}
                  className={cn(buttonVariants({ variant: "outline" }), "mt-5")}
                >
                  {section.cta.label}
                </Link>
              </div>
            </section>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
