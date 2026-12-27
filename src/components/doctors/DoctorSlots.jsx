"use client";


import {
  AlertTriangle,
  CalendarClock,
  CalendarX2,
  Clock,
  RotateCcw,
  User,
  Video,
} from "lucide-react";
import { usePublicDoctorSlots } from "@/hooks/useDoctors";
import { formatBDTFee, formatSlotDate, formatSlotTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function ModeChip({ mode }) {
  const isOnline = mode === "online";
  return (
    <Badge variant="secondary" className="gap-1.5">
      {isOnline ? (
        <Video className="size-3.5" aria-hidden="true" />
      ) : (
        <User className="size-3.5" aria-hidden="true" />
      )}
      {isOnline ? "Online" : "In-person"}
    </Badge>
  );
}

export default function DoctorSlots({ doctorId }) {
  const { data, isLoading, isError, error, refetch } = usePublicDoctorSlots(doctorId, {
    page: 1,
    limit: 50,
  });

  const slots = data?.data || [];
  const pagination = data?.pagination;

  const groups = new Map();
  for (const slot of slots) {
    if (!groups.has(slot.date)) {
      groups.set(slot.date, []);
    }
    groups.get(slot.date).push(slot);
  }
  const grouped = [...groups.entries()];

  return (
    <section aria-labelledby="doctor-slots-heading" className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="doctor-slots-heading" className="flex items-center gap-2 text-xl font-semibold">
          <CalendarClock className="size-5 text-primary" aria-hidden="true" />
          Available slots
        </h2>
        <p className="text-xs text-muted-foreground">Times in Asia/Dhaka (GMT+6)</p>
      </div>

      {isLoading ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          <span className="sr-only">Loading available slots…</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center"
        >
          <AlertTriangle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <p className="mt-3 font-medium">Could not load available slots</p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message ||
              "We could not load this doctor's slots right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : slots.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed bg-muted/40 p-8 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
            <CalendarX2 className="size-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-semibold">No available slots right now</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            This doctor has no open consultation slots at the moment. Please
            check back later or browse other specialists.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-6">
            {grouped.map(([date, daySlots]) => (
              <div key={date}>
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  {formatSlotDate(date)}
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {daySlots.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
                          {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
                        </span>
                        <ModeChip mode={slot.mode} />
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-primary">
                          {formatBDTFee(slot.fee)}
                        </span>
                        <Button size="sm" disabled aria-disabled="true" title="Booking opens in the next phase">
                          Book
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {pagination && pagination.total > slots.length ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Showing the first {slots.length} of {pagination.total} available slots.
            </p>
          ) : null}
          <p className="mt-4 text-xs text-muted-foreground">
            Booking opens in the next phase — slots above are preview only.
          </p>
        </>
      )}
    </section>
  );
}
