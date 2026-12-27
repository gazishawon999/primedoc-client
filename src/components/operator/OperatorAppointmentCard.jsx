import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Clock,
  User,
  Video,
  Wallet,
} from "lucide-react";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/appointments/AppointmentCard";
import {
  formatBDTFee,
  formatDepartmentName,
  formatSlotDate,
  formatSlotTime,
} from "@/lib/format";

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

export default function OperatorAppointmentCard({ appointment }) {
  const patient = appointment.patient;
  const isOnline = appointment.mode === "online";

  return (
    <article className="flex h-full flex-col rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-primary"
          >
            {getInitials(patient?.name)}
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold">
              {patient?.name || "Unknown patient"}
            </h3>
            {patient?.email ? (
              <p className="truncate text-sm text-muted-foreground">{patient.email}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Patient details unavailable</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <AppointmentStatusBadge status={appointment.status} />
          <PaymentStatusBadge paymentStatus={appointment.paymentStatus} />
        </div>
      </div>

      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium">{formatSlotDate(appointment.date)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
            {formatSlotTime(appointment.startTime)} – {formatSlotTime(appointment.endTime)}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            {isOnline ? (
              <Video className="size-4" aria-hidden="true" />
            ) : (
              <User className="size-4" aria-hidden="true" />
            )}
            {isOnline ? "Online" : "In-person"}
          </span>
        </div>
        <p className="text-muted-foreground">
          {appointment.specialization}
          {appointment.department
            ? ` · ${formatDepartmentName(appointment.department)}`
            : ""}
          {appointment.clinicName ? ` · ${appointment.clinicName}` : ""}
        </p>
        {appointment.symptoms ? (
          <p className="line-clamp-2 text-muted-foreground">{appointment.symptoms}</p>
        ) : null}
      </dl>

      <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
        <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
          <Wallet className="size-4" aria-hidden="true" />
          {formatBDTFee(appointment.fee)}
        </span>
        <Link
          href={`/dashboard/operator/appointments/${appointment.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          aria-label={`View appointment with ${patient?.name || "unknown patient"}`}
        >
          View details
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
