"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarClock,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Lock,
  Pencil,
  RotateCcw,
  Trash2,
  User,
  Video,
  X,
} from "lucide-react";
import SlotForm from "./SlotForm";
import Reveal from "@/components/shared/Reveal";
import {
  useOwnDoctorProfile,
  useOwnSlots,
  useDeleteSlot,
} from "@/hooks/useOperatorProfile";
import { formatBDTFee, formatSlotDate, formatSlotTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function StatusBadge({ status }) {
  return status === "booked" ? (
    <Badge variant="secondary" className="gap-1.5">
      <Lock className="size-3.5" aria-hidden="true" />
      Booked
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
    >
      Available
    </Badge>
  );
}

export default function OperatorSlots() {
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [editingSlot, setEditingSlot] = useState(null);
  const [slotToDelete, setSlotToDelete] = useState(null);

  const {
    data: profileData,
    isLoading: profileLoading,
    isError: profileIsError,
    error: profileError,
    refetch: refetchProfile,
  } = useOwnDoctorProfile();

  const profile = profileData?.data;
  const profileStatusCode = profileError?.response?.status;
  const hasNoProfile = profileIsError && profileStatusCode === 404;
  const isVerified = profile?.verificationStatus === "verified";

  const {
    data: slotsData,
    isLoading: slotsLoading,
    isFetching: slotsFetching,
    isError: slotsIsError,
    error: slotsError,
    refetch: refetchSlots,
  } = useOwnSlots(
    { date: dateFilter || undefined, page, limit: 10 },
    { enabled: Boolean(profile) },
  );

  const deleteSlot = useDeleteSlot();
  const slots = slotsData?.data || [];
  const pagination = slotsData?.pagination || {
    page,
    limit: 10,
    total: 0,
    totalPages: 0,
  };

  const grouped = new Map();
  for (const slot of slots) {
    if (!grouped.has(slot.date)) grouped.set(slot.date, []);
    grouped.get(slot.date).push(slot);
  }

  const handleDelete = async () => {
    if (!slotToDelete) return;
    try {
      await deleteSlot.mutateAsync({
        slotId: slotToDelete.id,
        doctorId: profile?.id,
      });
      toast.success("Slot deleted");
      setSlotToDelete(null);
      if (editingSlot?.id === slotToDelete.id) {
        setEditingSlot(null);
      }
      if (slots.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      }
    } catch (error) {
      const message =
        error?.response?.data?.message || "Could not delete this slot. Please try again.";
      toast.error(message);
      if (error?.response?.status === 409) {
        setSlotToDelete(null);
      }
    }
  };

  if (profileLoading) {
    return (
      <div aria-busy="true" className="space-y-6">
        <span className="sr-only">Loading your slots…</span>
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-72 rounded-3xl" />
        <Skeleton className="h-48 rounded-3xl" />
      </div>
    );
  }

  if (hasNoProfile) {
    return (
      <div className="rounded-3xl border border-dashed bg-muted/40 px-6 py-12 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
          <CalendarClock className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">Create your profile first</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          You need a PrimeDoc doctor profile before managing consultation
          slots. Head to your overview to create one.
        </p>
        <Link
          href="/dashboard/operator"
          className={cn(buttonVariants({ size: "lg" }), "mt-6")}
        >
          Go to profile overview
        </Link>
      </div>
    );
  }

  if (profileIsError || !profile) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
      >
        <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold">Could not load your profile</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {profileError?.response?.data?.message ||
            "We could not load your doctor profile right now. Please try again."}
        </p>
        <Button variant="outline" className="mt-5" onClick={() => refetchProfile()}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Doctor / Operator dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Schedule & slots</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Create consultation slots, adjust fees and times, and remove open
          slots. Booked slots stay locked until their appointment is resolved.
        </p>
      </Reveal>

      {!isVerified ? (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-800 dark:bg-amber-900/20">
          <Clock className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
          <p>
            <span className="font-semibold">Slot management unlocks after verification.</span>{" "}
            Your profile is currently <strong>{profile.verificationStatus}</strong>. Any
            existing slots are listed below, but creating or editing slots
            requires an approved profile.{" "}
            <Link href="/dashboard/operator" className="font-semibold text-primary hover:text-primary/80">
              View profile overview
            </Link>
          </p>
        </div>
      ) : (
        <section
          id="create-slot"
          aria-labelledby="create-slot-heading"
          className="mt-8 scroll-mt-24 rounded-3xl border bg-card p-6 sm:p-8"
        >
          <h2 id="create-slot-heading" className="text-xl font-semibold">Create a slot</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            One consultation window for {profile.name}. Overlapping or duplicate
            slots are rejected.
          </p>
          <div className="mt-5">
            <SlotForm onSuccess={() => setPage(1)} />
          </div>
        </section>
      )}

      {editingSlot && isVerified ? (
        <section
          id="edit-slot"
          aria-labelledby="edit-slot-heading"
          className="mt-6 scroll-mt-24 rounded-3xl border bg-card p-6 sm:p-8"
        >
          <h2 id="edit-slot-heading" className="text-xl font-semibold">Edit slot</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatSlotDate(editingSlot.date)} · {formatSlotTime(editingSlot.startTime)} –{" "}
            {formatSlotTime(editingSlot.endTime)}
          </p>
          <div className="mt-5">
            <SlotForm
              initialSlot={editingSlot}
              onSuccess={() => setEditingSlot(null)}
              onCancel={() => setEditingSlot(null)}
            />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="own-slots-heading" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="own-slots-heading" className="flex items-center gap-2 text-xl font-semibold">
              <CalendarClock className="size-5 text-primary" aria-hidden="true" />
              Your slots
            </h2>
            <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
              {slotsLoading
                ? "Loading slots…"
                : `${pagination.total} ${pagination.total === 1 ? "slot" : "slots"} found`}
              {slotsFetching && !slotsLoading ? " · Updating…" : ""}
            </p>
          </div>

          <div className="flex items-end gap-2">
            <div>
              <Label htmlFor="slot-date-filter">Filter by date</Label>
              <Input
                id="slot-date-filter"
                type="date"
                value={dateFilter}
                onChange={(event) => {
                  setDateFilter(event.target.value);
                  setPage(1);
                }}
                className="mt-1.5 h-10 w-44"
              />
            </div>
            {dateFilter ? (
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                aria-label="Clear date filter"
                onClick={() => {
                  setDateFilter("");
                  setPage(1);
                }}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>

        {slotsIsError ? (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
          >
            <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
            <p className="mt-4 font-semibold">Could not load your slots</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {slotsError?.response?.data?.message ||
                "We could not load your slots right now. Please try again."}
            </p>
            <Button variant="outline" className="mt-5" onClick={() => refetchSlots()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : slotsLoading ? (
          <div className="mt-6 space-y-3" aria-busy="true">
            <span className="sr-only">Loading your slots…</span>
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed bg-muted/40 p-10 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <CalendarX2 className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-semibold">
              {dateFilter ? "No slots on this date" : "No slots yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {dateFilter
                ? "Try a different date, or clear the filter to see all your slots."
                : isVerified
                  ? "Create your first slot above — it will appear here and in your public profile."
                  : "Slots you create after verification will appear here."}
            </p>
            {dateFilter ? (
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => {
                  setDateFilter("");
                  setPage(1);
                }}
              >
                <X className="size-4" aria-hidden="true" />
                Clear date filter
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className={cn("mt-6 space-y-6", slotsFetching && "opacity-60")}>
              {[...grouped.entries()].map(([date, daySlots]) => (
                <div key={date}>
                  <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    {formatSlotDate(date)}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {daySlots.map((slot) => {
                      const isBooked = slot.status === "booked";
                      return (
                        <li
                          key={slot.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3"
                        >
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
                              {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
                            </span>
                            <Badge variant="secondary" className="gap-1.5 capitalize">
                              {slot.mode === "online" ? (
                                <Video className="size-3.5" aria-hidden="true" />
                              ) : (
                                <User className="size-3.5" aria-hidden="true" />
                              )}
                              {slot.mode === "online" ? "Online" : "In-person"}
                            </Badge>
                            <StatusBadge status={slot.status} />
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-primary">
                              {formatBDTFee(slot.fee)}
                            </span>
                            {isBooked ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                                <Lock className="size-3.5" aria-hidden="true" />
                                Locked
                              </span>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={!isVerified}
                                  onClick={() => {
                                    setEditingSlot(slot);
                                    document
                                      .getElementById("edit-slot")
                                      ?.scrollIntoView({ behavior: "smooth" });
                                  }}
                                >
                                  <Pencil className="size-3.5" aria-hidden="true" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  disabled={!isVerified}
                                  onClick={() => setSlotToDelete(slot)}
                                >
                                  <Trash2 className="size-3.5" aria-hidden="true" />
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 ? (
              <nav aria-label="Slot pages" className="mt-10 flex items-center justify-center gap-3">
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
      </section>

      <Dialog
        open={Boolean(slotToDelete)}
        onOpenChange={(next) => {
          if (!next && !deleteSlot.isPending) setSlotToDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this slot?</DialogTitle>
            <DialogDescription>
              {slotToDelete
                ? `${formatSlotDate(slotToDelete.date)} · ${formatSlotTime(slotToDelete.startTime)} – ${formatSlotTime(slotToDelete.endTime)} · ${formatBDTFee(slotToDelete.fee)} will be permanently removed.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSlotToDelete(null)}
              disabled={deleteSlot.isPending}
            >
              Keep slot
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteSlot.isPending}
            >
              {deleteSlot.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {deleteSlot.isPending ? "Deleting…" : "Delete slot"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
