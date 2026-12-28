"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Pill,
  Play,
  RotateCcw,
  SearchX,
  TriangleAlert,
  User,
  UserCheck,
  UserX,
  Video,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/appointments/AppointmentCard";
import ConsultationNotesEditor from "./ConsultationNotesEditor";
import IssuePrescriptionDialog from "./IssuePrescriptionDialog";
import PrescriptionView from "@/components/prescriptions/PrescriptionView";
import {
  useMarkAttendance,
  useOperatorAppointment,
  useOperatorPrescription,
  useTransitionOperatorAppointment,
} from "@/hooks/useOperatorAppointments";
import {
  formatBDTFee,
  formatDepartmentName,
  formatSlotDate,
  formatSlotTime,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const APPOINTMENT_ID_RE = /^[a-f\d]{24}$/i;

function getInitials(name) {
  return (
    (name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

function formatTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function BackLink() {
  return (
    <Link
      href="/dashboard/operator/appointments"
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
        This appointment may not exist, or it belongs to a different doctor.
      </p>
      <Link href="/dashboard/operator/appointments" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to queue
      </Link>
    </div>
  );
}

export default function OperatorAppointmentDetail({ appointmentId }) {
  const isValidId = APPOINTMENT_ID_RE.test(appointmentId || "");
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useOperatorAppointment(appointmentId, { enabled: isValidId });
  const transition = useTransitionOperatorAppointment();
  const markAttendance = useMarkAttendance();
  const {
    data: prescriptionData,
    isLoading: isPrescriptionLoading,
    isError: isPrescriptionError,
    error: prescriptionError,
    refetch: refetchPrescription,
  } = useOperatorPrescription(appointmentId, { enabled: isValidId });
  const [prescriptionDialogOpen, setPrescriptionDialogOpen] = useState(false);
  const [pendingAttendance, setPendingAttendance] = useState(null);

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
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Could not load appointment</h1>
        <p className="mt-3 text-base text-muted-foreground">
          {error?.response?.data?.message ||
            "We could not load this appointment right now. Please try again."}
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
          <Link href="/dashboard/operator/appointments" className={cn(buttonVariants({ variant: "outline" }))}>
            Back to queue
          </Link>
        </div>
      </div>
    );
  }

  const appointment = data?.data;
  if (!appointment) {
    return <NotFoundState />;
  }

  const patient = appointment.patient;
  const isOnline = appointment.mode === "online";
  const isPaid = appointment.paymentStatus === "paid";
  const canStart = appointment.status === "confirmed" && isPaid;
  const canComplete = appointment.status === "in-progress" && isPaid;
  const paidAtLabel = appointment.paidAt ? formatTimestamp(appointment.paidAt) : null;

  const handleTransition = async (targetStatus) => {
    try {
      await transition.mutateAsync({ appointmentId: appointment.id, targetStatus });
      toast.success(
        targetStatus === "completed" ? "Appointment completed" : "Appointment started",
      );
    } catch (transitionError) {
      const status = transitionError?.response?.status;
      const message =
        status === 409
          ? "This appointment's status has changed. Refreshing the latest details…"
          : transitionError?.response?.data?.message ||
            "Could not update this appointment. Please try again.";
      toast.error(message);
      if (status === 409) {
        refetch();
      }
    }
  };

  let actionNote = null;
  if (appointment.status === "pending") {
    actionNote = "This appointment is still pending payment — it can only be started once the patient has paid and it is confirmed.";
  } else if (appointment.status === "confirmed" && !isPaid) {
    actionNote = "This appointment is not marked as paid yet, so it cannot be started.";
  } else if (appointment.status === "cancelled") {
    actionNote = "This appointment was cancelled and has no further actions.";
  } else if (appointment.status === "completed") {
    actionNote = "This appointment is completed.";
  }

  // Attendance: markable only for confirmed/in-progress paid appointments,
  // and immutable once recorded (backend enforces all of this too).
  const attendedState = appointment.attendance?.attended ?? null;
  const markedAtLabel = appointment.attendance?.markedAt
    ? formatTimestamp(appointment.attendance.markedAt)
    : null;
  const canMarkAttendance =
    (appointment.status === "confirmed" || appointment.status === "in-progress") &&
    isPaid &&
    attendedState === null;

  const handleMarkAttendance = async (attended) => {
    setPendingAttendance(attended);
    try {
      await markAttendance.mutateAsync({ appointmentId: appointment.id, attended });
      toast.success(attended ? "Patient marked as attended" : "Patient marked as no-show");
    } catch (attendanceError) {
      const status = attendanceError?.response?.status;
      const message =
        status === 409
          ? "Attendance has already been recorded for this appointment. Refreshing the latest details…"
          : attendanceError?.response?.data?.message ||
            "Could not record attendance. Please try again.";
      toast.error(message);
      if (status === 409) {
        refetch();
      }
    } finally {
      setPendingAttendance(null);
    }
  };

  // Consultation notes + prescription eligibility (mirrors backend gates).
  const canEditNotes =
    (appointment.status === "confirmed" ||
      appointment.status === "in-progress" ||
      appointment.status === "completed") &&
    isPaid;
  const notesEligibilityNote =
    appointment.status === "cancelled"
      ? "Notes cannot be added to a cancelled appointment."
      : "Notes can be saved once this appointment is confirmed and paid.";

  const prescription = prescriptionData?.data ?? null;
  const canIssuePrescription =
    (appointment.status === "in-progress" || appointment.status === "completed") &&
    isPaid &&
    !prescription &&
    !isPrescriptionLoading &&
    !isPrescriptionError;
  let prescriptionNote = null;
  if (!prescription && !isPrescriptionLoading && !isPrescriptionError) {
    if (appointment.status === "pending" || !isPaid) {
      prescriptionNote = "A prescription can be issued once this appointment is paid.";
    } else if (appointment.status === "confirmed") {
      prescriptionNote = "A prescription can be issued once the consultation has started.";
    } else if (appointment.status === "cancelled") {
      prescriptionNote = "A prescription cannot be issued for a cancelled appointment.";
    }
  }

  return (
    <div>
      <BackLink />

      <div className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-primary"
            >
              {getInitials(patient?.name)}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold tracking-tight">
                {patient?.name || "Unknown patient"}
              </h1>
              {patient?.email ? (
                <p className="mt-0.5 truncate text-sm text-muted-foreground">{patient.email}</p>
              ) : (
                <p className="mt-0.5 text-sm text-muted-foreground">Patient details unavailable</p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                {appointment.doctorName}
                {appointment.specialization ? ` · ${appointment.specialization}` : ""}
                {appointment.department
                  ? ` · ${formatDepartmentName(appointment.department)}`
                  : ""}
              </p>
            </div>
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
            <dd className="mt-1 font-semibold text-primary">{formatBDTFee(appointment.fee)}</dd>
          </div>
          {appointment.clinicName ? (
            <div className="sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <Building2 className="size-4" aria-hidden="true" />
                Clinic
              </dt>
              <dd className="mt-1 font-medium">{appointment.clinicName}</dd>
            </div>
          ) : null}
          {paidAtLabel ? (
            <div>
              <dt className="text-muted-foreground">Paid at</dt>
              <dd className="mt-1 font-medium">{paidAtLabel}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
       <div className="space-y-6">
        <section aria-labelledby="appointment-symptoms-heading" className="rounded-3xl border bg-card p-6 sm:p-8">
          <h2 id="appointment-symptoms-heading" className="text-lg font-semibold">
            Symptoms / notes
          </h2>
          <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
            {appointment.symptoms || "The patient did not add any notes for this appointment."}
          </p>

          {appointment.statusHistory?.length ? (
            <div className="mt-8">
              <h3 className="flex items-center gap-2 font-semibold">
                <History className="size-4 text-primary" aria-hidden="true" />
                Status history
              </h3>
              <ul className="mt-3 space-y-2">
                {appointment.statusHistory.map((entry, index) => (
                  <li
                    key={`${entry.to}-${entry.at}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 px-4 py-2.5 text-sm"
                  >
                    <span className="capitalize">
                      {entry.from || "—"} → {entry.to || "—"}
                    </span>
                    <span className="text-muted-foreground">
                      {entry.at ? formatTimestamp(entry.at) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <ConsultationNotesEditor
          appointmentId={appointment.id}
          canEdit={canEditNotes}
          eligibilityNote={notesEligibilityNote}
        />

        <section aria-labelledby="prescription-heading" className="rounded-3xl border bg-card p-6 sm:p-8">
          <h2 id="prescription-heading" className="flex items-center gap-2 text-lg font-semibold">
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
                downloadPath={`/operator/appointments/${appointment.id}/prescription/download`}
              />
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              {prescriptionNote || "No prescription has been issued for this appointment yet."}
            </p>
          )}
        </section>
       </div>

        <aside className="rounded-3xl border bg-card p-6" aria-label="Appointment actions">
          <h2 className="font-semibold">Actions</h2>
          <div className="mt-4 space-y-3">
            <div className="rounded-xl bg-muted/50 p-4">
              <h3 className="text-sm font-semibold">Attendance</h3>
              {attendedState !== null ? (
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm font-medium">
                  {attendedState ? (
                    <>
                      <UserCheck className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      Attended
                    </>
                  ) : (
                    <>
                      <UserX className="size-4 text-destructive" aria-hidden="true" />
                      No-show
                    </>
                  )}
                  {markedAtLabel ? (
                    <span className="font-normal text-muted-foreground">· {markedAtLabel}</span>
                  ) : null}
                </p>
              ) : canMarkAttendance ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    disabled={markAttendance.isPending}
                    onClick={() => handleMarkAttendance(true)}
                  >
                    {pendingAttendance === true ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <UserCheck className="size-4" aria-hidden="true" />
                    )}
                    Attended
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={markAttendance.isPending}
                    onClick={() => handleMarkAttendance(false)}
                  >
                    {pendingAttendance === false ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <UserX className="size-4" aria-hidden="true" />
                    )}
                    No-show
                  </Button>
                </div>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Attendance can be marked for confirmed, paid appointments before they are
                  completed.
                </p>
              )}
            </div>
            {canStart ? (
              <Button
                className="w-full"
                disabled={transition.isPending}
                onClick={() => handleTransition("in-progress")}
              >
                {transition.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
                Start appointment
              </Button>
            ) : null}
            {canComplete ? (
              <Button
                className="w-full"
                disabled={transition.isPending}
                onClick={() => handleTransition("completed")}
              >
                {transition.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                )}
                Complete appointment
              </Button>
            ) : null}
            {canIssuePrescription ? (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setPrescriptionDialogOpen(true)}
              >
                <Pill className="size-4" aria-hidden="true" />
                Issue prescription
              </Button>
            ) : null}
            {actionNote ? (
              <p className="text-xs leading-relaxed text-muted-foreground">{actionNote}</p>
            ) : null}
          </div>
        </aside>
      </div>

      <IssuePrescriptionDialog
        appointmentId={appointment.id}
        open={prescriptionDialogOpen}
        onOpenChange={setPrescriptionDialogOpen}
        onConflict={() => refetchPrescription()}
      />
    </div>
  );
}
