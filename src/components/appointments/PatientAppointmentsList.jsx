"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import Reveal from "@/components/shared/Reveal";
import AppointmentCard from "./AppointmentCard";
import { usePatientAppointments } from "@/hooks/useAppointments";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function PatientAppointmentsList() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isError, error, refetch } =
    usePatientAppointments({
      status: status === "all" ? undefined : status,
      page,
      limit: 10,
    });

  const appointments = data?.data || [];
  const pagination = data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };

  const selectStatus = (value) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Patient dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">All appointments</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Every booking you have made on PrimeDoc, newest filters applied
          first by appointment date.
        </p>
      </Reveal>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by appointment status">
        {STATUS_TABS.map((tab) => (
          <Button
            key={tab.value}
            type="button"
            size="sm"
            variant={status === tab.value ? "default" : "outline"}
            aria-pressed={status === tab.value}
            onClick={() => selectStatus(tab.value)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {isLoading
          ? "Loading appointments…"
          : `${pagination.total} ${pagination.total === 1 ? "appointment" : "appointments"} found`}
        {isFetching && !isLoading ? " · Updating…" : ""}
      </p>

      {isError ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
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
      ) : isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2" aria-busy="true">
          <span className="sr-only">Loading appointments…</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
            <CalendarX2 className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-semibold">
            {status === "all" ? "No appointments yet" : `No ${status} appointments`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {status === "all"
              ? "When you book a consultation, it will appear here with its payment state."
              : "Try a different status filter, or book a new appointment."}
          </p>
        </div>
      ) : (
        <>
          <div className={cn("mt-6 grid gap-4 sm:grid-cols-2", isFetching && "opacity-60")}>
            {appointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))}
          </div>

          {pagination.totalPages > 1 ? (
            <nav aria-label="Appointment pages" className="mt-10 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
