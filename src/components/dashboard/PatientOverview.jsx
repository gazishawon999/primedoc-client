"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CreditCard,
  History,
  RotateCcw,
} from "lucide-react";
import Reveal from "@/components/shared/Reveal";
import AppointmentCard from "@/components/appointments/AppointmentCard";
import { usePatientAppointments } from "@/hooks/useAppointments";
import { getAppointmentStartInstant } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const UPCOMING_STATUSES = new Set(["pending", "confirmed", "in-progress"]);

function partitionAppointments(appointments) {
  const now = new Date();
  const isFuture = (appointment) => {
    const start = getAppointmentStartInstant(appointment);
    return start !== null && start > now;
  };

  return {
    upcoming: appointments.filter(
      (appointment) =>
        UPCOMING_STATUSES.has(appointment.status) && isFuture(appointment),
    ),
    pendingPayment: appointments.filter(
      (appointment) =>
        appointment.status === "pending" &&
        (appointment.paymentStatus ?? "unpaid") === "unpaid",
    ),
    history: appointments.filter(
      (appointment) =>
        appointment.status === "completed" ||
        appointment.status === "cancelled" ||
        !isFuture(appointment),
    ),
    paid: appointments.filter((appointment) => appointment.paymentStatus === "paid"),
  };
}

function Section({
  id,
  icon: Icon,
  title,
  description,
  appointments,
  emptyTitle,
  emptyText,
  cta,
  viewAllHref,
}) {
  return (
    <section
      id={id}
      aria-label={title}
      className="scroll-mt-32 rounded-3xl border bg-card p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            {description ? (
              <p className="text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
        </div>
        {viewAllHref && appointments.length > 0 ? (
          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          >
            View all
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      {appointments.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-muted/40 px-6 py-10 text-center">
          <p className="font-medium">{emptyTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {emptyText}
          </p>
          {cta ? (
            <Link href={cta.href} className={cn(buttonVariants({ variant: "outline" }), "mt-5")}>
              {cta.label}
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {appointments.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function PatientOverview() {
  const { data, isLoading, isError, error, refetch } = usePatientAppointments({
    page: 1,
    limit: 50,
  });

  const appointments = data?.data || [];
  const pagination = data?.pagination;
  const partitioned = partitionAppointments(appointments);
  const isTruncated = (pagination?.total ?? 0) > appointments.length;

  const summaryCards = [
    {
      icon: CalendarClock,
      title: "Upcoming appointments",
      count: partitioned.upcoming.length,
      description: "Scheduled visits that are still ahead of you.",
      href: "#upcoming",
      action: "View upcoming",
    },
    {
      icon: History,
      title: "Appointment history",
      description: "Completed, cancelled, and past visits.",
      count: partitioned.history.length,
      href: "#history",
      action: "View history",
    },
    {
      icon: CreditCard,
      title: "Payment history",
      description: "Appointments you have paid for.",
      count: partitioned.paid.length,
      href: "#payments",
      action: "View payments",
    },
  ];

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Patient dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Your care, organized</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Your upcoming visits, past appointments, and payments — updated live
          from your PrimeDoc bookings.
        </p>
      </Reveal>

      {isError ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load your appointments</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message ||
              "We could not load your appointments right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {summaryCards.map((card, index) => (
              <Reveal key={card.title} delay={index * 0.08}>
                <div className="flex h-full flex-col rounded-2xl border bg-card p-5">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
                    <card.icon className="size-5" aria-hidden="true" />
                  </span>
                  {isLoading ? (
                    <Skeleton className="mt-4 h-8 w-14" aria-hidden="true" />
                  ) : (
                    <p className="mt-4 text-3xl font-bold">{card.count}</p>
                  )}
                  <h2 className="mt-1 font-semibold">{card.title}</h2>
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

          {isTruncated ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Showing your first {appointments.length} appointments here. Open{" "}
              <Link href="/dashboard/patient/appointments" className="font-semibold text-primary hover:text-primary/80">
                All appointments
              </Link>{" "}
              for the full paginated list.
            </p>
          ) : null}

          {isLoading ? (
            <div className="mt-8 space-y-6" aria-busy="true">
              <span className="sr-only">Loading your appointments…</span>
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-44 rounded-3xl" />
              ))}
            </div>
          ) : (
            <div className="mt-8 space-y-6">
              <Section
                id="upcoming"
                icon={CalendarClock}
                title="Upcoming appointments"
                appointments={partitioned.upcoming.slice(0, 6)}
                emptyTitle="No upcoming appointments yet"
                emptyText="When you book a consultation, it will show up here with the doctor, date, time, and visit type."
                cta={{ label: "Find a doctor", href: "/doctors" }}
                viewAllHref="/dashboard/patient/appointments"
              />
              <Section
                id="pending-payment"
                icon={CreditCard}
                title="Pending payment"
                description="Booked appointments waiting for payment to be confirmed."
                appointments={partitioned.pendingPayment.slice(0, 6)}
                emptyTitle="Nothing awaiting payment"
                emptyText="New bookings that still need payment will appear here so you can complete them from the appointment page."
                cta={{ label: "Find a doctor", href: "/doctors" }}
                viewAllHref="/dashboard/patient/appointments"
              />
              <Section
                id="history"
                icon={History}
                title="Appointment history"
                appointments={[...partitioned.history].reverse().slice(0, 5)}
                emptyTitle="No visit history yet"
                emptyText="Completed, cancelled, and past appointments will be kept here so you can revisit past care details."
                cta={{ label: "Browse departments", href: "/#departments" }}
                viewAllHref="/dashboard/patient/appointments"
              />
              <Section
                id="payments"
                icon={CreditCard}
                title="Payment history"
                description="Appointments you have paid for, most recent first."
                appointments={[...partitioned.paid].reverse().slice(0, 5)}
                emptyTitle="No payments yet"
                emptyText="Paid appointments will be listed here once you complete a payment."
                cta={{ label: "Find a doctor", href: "/doctors" }}
                viewAllHref="/dashboard/patient/appointments"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
