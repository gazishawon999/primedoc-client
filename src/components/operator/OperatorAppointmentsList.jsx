"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
} from "lucide-react";
import Reveal from "@/components/shared/Reveal";
import OperatorAppointmentCard from "./OperatorAppointmentCard";
import { useOperatorAppointments } from "@/hooks/useOperatorAppointments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function OperatorAppointmentsList() {
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useOperatorAppointments({
      status: status || undefined,
      date: date || undefined,
      page,
      limit: 10,
    });

  const appointments = data?.data || [];
  const pagination = data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const hasFilters = Boolean(status || date);

  const clearFilters = () => {
    setStatus("");
    setDate("");
    setPage(1);
  };

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Doctor / Operator dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Patient queue</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Appointments booked with you, in chronological order. Open an
          appointment to start or complete the consultation.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="queue-status">Status</Label>
            <select
              id="queue-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="mt-1.5 h-11 w-44 rounded-lg border border-input bg-background px-3 text-base shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="queue-date">Date</Label>
            <Input
              id="queue-date"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setPage(1);
              }}
              className="mt-1.5 h-11 w-44"
            />
          </div>
          {hasFilters ? (
            <Button type="button" variant="outline" onClick={clearFilters}>
              <X className="size-4" aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>
      </Reveal>

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {isLoading
          ? "Loading your queue…"
          : `${pagination.total} ${pagination.total === 1 ? "appointment" : "appointments"} found`}
        {isFetching && !isLoading ? " · Updating…" : ""}
      </p>

      {isError ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load your queue</h2>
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
            {hasFilters ? "No appointments match these filters" : "No appointments yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {hasFilters
              ? "Try a different status or date, or clear the filters to see your full queue."
              : "When patients book your slots, their appointments will appear here in date order."}
          </p>
          {hasFilters ? (
            <Button variant="outline" className="mt-5" onClick={clearFilters}>
              <X className="size-4" aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className={cn("mt-6 grid gap-4 sm:grid-cols-2", isFetching && "opacity-60")}>
            {appointments.map((appointment) => (
              <OperatorAppointmentCard key={appointment.id} appointment={appointment} />
            ))}
          </div>

          {pagination.totalPages > 1 ? (
            <nav aria-label="Appointment queue pages" className="mt-10 flex items-center justify-center gap-3">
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
