"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  Clock,
  Pill,
  RotateCcw,
  SearchX,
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
