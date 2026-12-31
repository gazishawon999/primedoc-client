"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  Clock,
  Loader2,
  Pill,
  RotateCcw,
  SearchX,
  Star,
  TriangleAlert,
  User,
  Video,
  Wallet,
} from "lucide-react";
import CancelAppointmentButton from "./CancelAppointmentButton";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "./AppointmentCard";
import PayNowButton from "@/components/payments/PayNowButton";
import PrescriptionView from "@/components/prescriptions/PrescriptionView";
import {
  usePatientAppointment,
  usePatientPrescription,
  usePaymentStatus,
} from "@/hooks/useAppointments";
import {
  canCancelAppointment,
  formatBDTFee,
  formatDepartmentName,
  formatSlotDate,
  formatSlotTime,
  isAppointmentInFuture,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import api from "@/lib/api";
import { triggerBlobDownload } from "@/lib/doctorDocuments";
import { toast } from "sonner";

const APPOINTMENT_ID_RE = /^[a-f\d]{24}$/i;

function BackLink() {
  return (
    <Link
      href="/dashboard/patient/appointments"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All appointments
    </Link>
  );
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <span className="sr-only">Loading appointment…</span>
      <Skeleton className="h-5 w-44" />
      <Skeleton className="h-48 rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-56 rounded-3xl" />
      </div>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="mx-auto max-w-md py-16 text-center sm:py-24">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
        <SearchX className="size-7" aria-hidden="true" />
      </span>
      <h1 className="mt-6 text-2xl font-bold tracking-tight">Appointment not found</h1>
      <p className="mt-3 text-base text-muted-foreground">
        This appointment may not exist, or it belongs to a different account.
      </p>
      <Link href="/dashboard/patient/appointments" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to appointments
      </Link>
    </div>
  );
}

function formatPaidAt(paidAt) {
  const date = new Date(paidAt);
  if (Number.isNaN(date.getTime())) return null;
  return `${formatSlotDate(paidAt.slice(0, 10))} · ${formatSlotTime(paidAt.slice(11, 16))}`;
}

function DownloadReceiptButton({ appointmentId }) {
  const [pending, setPending] = useState(false);
  const handle = async () => {
    if (pending) return;
    setPending(true);
    try {
      const response = await api.get("/appointments/" + appointmentId + "/receipt", {
        responseType: "blob",
      });
      const blob =
        response.data instanceof Blob
          ? response.data
          : new Blob([response.data], { type: "text/plain; charset=utf-8" });
      const disposition = response.headers?.["content-disposition"] || "";
      const match = disposition.match(/filename="([^"]+)"/i);
      const filename = match ? match[1] : "primedoc-receipt-" + appointmentId + ".txt";
      triggerBlobDownload(blob, filename);
      toast.success("Receipt downloaded");
    } catch (err) {
      const msg = err?.response?.data?.message || "Could not download receipt. Please try again.";
      toast.error(msg);
    } finally {
      setPending(false);
    }
  };
  return (
    <Button type="button" variant="outline" size="sm" className="w-full" onClick={handle} disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
      {pending ? "Downloading…" : "Download receipt"}
    </Button>
  );
}

function RatingSubmission({ appointmentId }) {
  const [submitting, setSubmitting] = useState(false);
  const [score, setScore] = useState(null);
  const [comment, setComment] = useState("");
  const [existingRating, setExistingRating] = useState(null);
  const [loadingRating, setLoadingRating] = useState(true);
  const [rated, setRated] = useState(false);
  const [ratingFetchError, setRatingFetchError] = useState(null);

  const fetchRating = useCallback(async () => {
    setLoadingRating(true);
    setRatingFetchError(null);
    try {
      const response = await api.get(`/appointments/${appointmentId}/rating`);
      const rating = response?.data?.data ?? null;
      if (rating) {
        setExistingRating(rating);
        setRated(true);
        setScore(rating.score);
        if (rating.comment) setComment(rating.comment);
      } else {
        setExistingRating(null);
        setRated(false);
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) {
        setExistingRating(null);
        setRated(false);
      } else {
        setRatingFetchError(err?.response?.data?.message || "Could not load rating. Please try again.");
      }
    } finally {
      setLoadingRating(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await fetchRating();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchRating]);

  async function handleSubmit() {
    if (submitting || score === null) return;
    setSubmitting(true);
    try {
      await api.post(`/appointments/${appointmentId}/rating`, {
        score,
        comment: comment.trim() ? comment.trim() : undefined,
      });
      setRated(true);
      setExistingRating({ score, comment: comment.trim() || null });
      toast.success("Rating submitted");
    } catch (err) {
      const msg = err?.response?.data?.message || "Could not submit rating. Please try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingRating) {
    return (
      <div className="rounded-xl border border-dashed bg-muted/30 px-4 py-4 text-center">
        <span className="sr-only">Loading rating…</span>
        <div className="flex items-center justify-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="size-5 animate-pulse rounded-full bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (ratingFetchError) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-4 text-center">
        <TriangleAlert className="mx-auto size-5 text-destructive" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-destructive">{ratingFetchError}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          disabled={loadingRating}
          onClick={() => fetchRating()}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Retry
        </Button>
      </div>
    );
  }

  if (rated && existingRating) {
    return (
      <div className="rounded-xl border bg-muted/40 px-4 py-4">
        <p className="text-xs font-medium text-muted-foreground">Your rating</p>
        <div className="mt-1.5 flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={cn(
                "size-4",
                i < existingRating.score ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30",
              )}
              aria-hidden="true"
            />
          ))}
          <span className="ml-2 text-sm font-semibold">{existingRating.score}</span>
        </div>
        {existingRating.comment ? (
          <p className="mt-2 text-sm text-muted-foreground">{existingRating.comment}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card px-4 py-4 space-y-3">
      <p className="text-xs font-medium text-muted-foreground">Rate this visit</p>
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <button
            key={i}
            type="button"
            disabled={submitting}
            onClick={() => setScore(i + 1)}
            className="rounded p-1 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Rate ${i + 1} star${i === 0 ? "" : "s"}`}
          >
            <Star
              className={cn(
                "size-5 transition-colors",
                score !== null && i < score
                  ? "fill-amber-400 text-amber-400"
                  : "text-muted-foreground/40 hover:text-amber-400",
              )}
              aria-hidden="true"
            />
          </button>
        ))}
        {score !== null ? (
          <span className="ml-2 text-sm font-semibold">{score} / 5</span>
        ) : null}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment…"
        maxLength={1000}
        rows={3}
        disabled={submitting}
        className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      />
      <Button
        type="button"
        size="sm"
        className="w-full"
        onClick={handleSubmit}
        disabled={submitting || score === null}
      >
        {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {submitting ? "Submitting…" : "Submit rating"}
      </Button>
    </div>
  );
}

export default function AppointmentDetail({ appointmentId }) {
  const isValidId = APPOINTMENT_ID_RE.test(appointmentId || "");
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = usePatientAppointment(appointmentId, { enabled: isValidId });
  const {
    data: paymentStatusData,
    refetch: refetchPaymentStatus,
  } = usePaymentStatus(appointmentId, { enabled: isValidId });
  const {
    data: prescriptionData,
    isLoading: isPrescriptionLoading,
    isError: isPrescriptionError,
    error: prescriptionError,
    refetch: refetchPrescription,
  } = usePatientPrescription(appointmentId, { enabled: isValidId });

  if (!isValidId) {
    return <NotFoundState />;
  }

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (isError) {
    const status = error?.response?.status;
    if (status === 400 || status === 404) {
      return <NotFoundState />;
    }
    return (
      <div role="alert" className="mx-auto max-w-md py-16 text-center sm:py-24">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <TriangleAlert className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          Could not load this appointment
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          {error?.response?.data?.message ||
            "We could not load this appointment right now. Please try again."}
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button
            onClick={() => {
              refetch();
              refetchPaymentStatus();
            }}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
          <Link href="/dashboard/patient/appointments" className={cn(buttonVariants({ variant: "outline" }))}>
            All appointments
          </Link>
        </div>
      </div>
    );
  }

  const appointment = data?.data;
  if (!appointment) {
    return <NotFoundState />;
  }

  const paymentStatus = paymentStatusData?.data;
  // The prescription hook resolves 404 (none issued yet) to null.
  const prescription = prescriptionData?.data ?? null;
  const isOnline = appointment.mode === "online";
  const showPay = appointment.status === "pending" && appointment.paymentStatus === "unpaid";
  const showCancel = canCancelAppointment(appointment);
  const paidAtLabel = paymentStatus?.paidAt ? formatPaidAt(paymentStatus.paidAt) : null;

  let actionNote = null;
  if (appointment.status === "cancelled") {
    actionNote = "This appointment is cancelled and cannot be paid or rebooked from here.";
  } else if (appointment.paymentStatus === "paid") {
    actionNote = "This appointment is paid. Paid appointments cannot be cancelled here.";
  } else if (!isAppointmentInFuture(appointment)) {
    actionNote = "This appointment has already started, so it can no longer be paid or cancelled here.";
  } else if (appointment.status !== "pending") {
    actionNote = "Only pending, unpaid appointments can be paid or cancelled here.";
  }

  return (
    <div>
      <BackLink />

      <div className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground">
              {appointment.specialization}
              {appointment.department
                ? ` · ${formatDepartmentName(appointment.department)}`
                : ""}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {appointment.doctorName}
            </h1>
            {appointment.clinicName ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Building2 className="size-4 shrink-0" aria-hidden="true" />
                {appointment.clinicName}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <AppointmentStatusBadge status={appointment.status} />
            <PaymentStatusBadge paymentStatus={appointment.paymentStatus} />
          </div>
        </div>

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <CalendarClock className="size-4" aria-hidden="true" />
              Date
            </dt>
            <dd className="mt-1 font-medium">{formatSlotDate(appointment.date)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-4" aria-hidden="true" />
              Time
            </dt>
            <dd className="mt-1 font-medium">
              {formatSlotTime(appointment.startTime)} – {formatSlotTime(appointment.endTime)}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              {isOnline ? (
                <Video className="size-4" aria-hidden="true" />
              ) : (
                <User className="size-4" aria-hidden="true" />
              )}
              Visit type
            </dt>
            <dd className="mt-1">
              <Badge variant="secondary">{isOnline ? "Online" : "In-person"}</Badge>
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Wallet className="size-4" aria-hidden="true" />
              Fee
            </dt>
            <dd className="mt-1 font-semibold text-primary">
              {formatBDTFee(appointment.fee)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
       <div className="space-y-6">
        <section aria-labelledby="appointment-symptoms-heading" className="rounded-3xl border bg-card p-6 sm:p-8">
          <h2 id="appointment-symptoms-heading" className="text-lg font-semibold">
            Symptoms / notes
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {appointment.symptoms || "No symptoms or notes were added for this appointment."}
          </p>
        </section>

        <section aria-labelledby="patient-prescription-heading" className="rounded-3xl border bg-card p-6 sm:p-8">
          <h2 id="patient-prescription-heading" className="flex items-center gap-2 text-lg font-semibold">
            <Pill className="size-5 text-primary" aria-hidden="true" />
            Prescription
          </h2>
          {isPrescriptionLoading ? (
            <div aria-busy="true" className="mt-4">
              <span className="sr-only">Loading prescription…</span>
              <Skeleton className="h-36 rounded-xl" />
            </div>
          ) : isPrescriptionError ? (
            <div role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-center">
              <TriangleAlert className="mx-auto size-6 text-destructive" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium">Could not load the prescription</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                {prescriptionError?.response?.data?.message || "Please try again."}
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => refetchPrescription()}>
                <RotateCcw className="size-4" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : prescription ? (
            <div className="mt-4">
              <PrescriptionView
                prescription={prescription}
                downloadPath={`/appointments/${appointment.id}/prescription/download`}
              />
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed bg-muted/30 px-4 py-6 text-center">
              <p className="font-medium">No prescription issued yet</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                Your doctor has not issued a prescription for this appointment. It will appear
                here once they do.
              </p>
            </div>
          )}
        </section>
       </div>

        <aside className="rounded-3xl border bg-card p-6" aria-label="Payment and actions">
          <h2 className="font-semibold">Payment</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium capitalize">
                {(paymentStatus?.paymentStatus ?? appointment.paymentStatus).replaceAll("_", " ")}
              </dd>
            </div>
            {paidAtLabel ? (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Paid at</dt>
                <dd className="font-medium">{paidAtLabel}</dd>
              </div>
            ) : null}
            {paymentStatus?.latestPayment?.status ? (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Latest attempt</dt>
                <dd className="font-medium capitalize">
                  {paymentStatus.latestPayment.status.replaceAll("_", " ")}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-5 space-y-3">
            {showPay ? <PayNowButton appointmentId={appointment.id} label="Pay securely" /> : null}
            {appointment.paymentStatus === "paid" ? (
              <DownloadReceiptButton appointmentId={appointment.id} />
            ) : null}
            {appointment.status === "completed" && appointment.paymentStatus === "paid" ? (
              <RatingSubmission appointmentId={appointment.id} />
            ) : null}
            {showCancel ? (
              <CancelAppointmentButton
                appointment={appointment}
                className="w-full"
                onCancelled={() => {
                  refetch();
                  refetchPaymentStatus();
                }}
              />
            ) : null}
            {actionNote ? (
              <p className="text-xs leading-relaxed text-muted-foreground">{actionNote}</p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
