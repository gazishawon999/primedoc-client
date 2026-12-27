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
  formatBDTFee,
  formatDepartmentName,
  formatSlotDate,
  formatSlotTime,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const APPOINTMENT_STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  confirmed: "",
  "in-progress": "bg-accent text-primary",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/10 text-destructive",
};

export function AppointmentStatusBadge({ status }) {
  return (
    <Badge
      variant="outline"
      className={cn("capitalize", APPOINTMENT_STATUS_STYLES[status])}
    >
      {status?.replaceAll("-", " ")}
    </Badge>
  );
}

export function PaymentStatusBadge({ paymentStatus }) {
  const paid = paymentStatus === "paid";
  return (
    <Badge
      variant="outline"
      className={cn(
        "capitalize",
        paid
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
          : "text-muted-foreground",
      )}
    >
      {paid ? "Paid" : "Unpaid"}
    </Badge>
  );
}

export default function AppointmentCard({ appointment }) {
  const isOnline = appointment.mode === "online";

  return (
    <article className="flex h-full flex-col rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{appointment.doctorName}</h3>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {appointment.specialization}
            {appointment.department
              ? ` · ${formatDepartmentName(appointment.department)}`
              : ""}
          </p>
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
          <span className="inline-flex items-center gap-2">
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
        {appointment.clinicName ? (
          <p className="text-muted-foreground">{appointment.clinicName}</p>
        ) : null}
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
          href={`/dashboard/patient/appointments/${appointment.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          aria-label={`View appointment with ${appointment.doctorName}`}
        >
          View details
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
