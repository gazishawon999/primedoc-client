export function formatBDTFee(fee) {
  if (typeof fee !== "number" || !Number.isFinite(fee)) {
    return "Fee not listed";
  }
  return `৳${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: Number.isInteger(fee) ? 0 : 2,
  }).format(fee)}`;
}

export function formatDepartmentName(slug) {
  if (!slug) return "General";
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function parseTimeToDate(time) {
  const [hours, minutes] = String(time).split(":").map(Number);
  const date = new Date();
  date.setHours(hours || 0, minutes || 0, 0, 0);
  return date;
}

export function formatSlotTime(time) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parseTimeToDate(time));
}

// Appointment/slot wall-clock times are Asia/Dhaka (UTC+6, no DST), which
// matches the backend's SLOT_TIME_ZONE simplification for future checks.
export function getAppointmentStartInstant(appointment) {
  if (!appointment?.date || !appointment?.startTime) {
    return null;
  }
  const instant = new Date(`${appointment.date}T${appointment.startTime}:00+06:00`);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

export function isAppointmentInFuture(appointment) {
  const start = getAppointmentStartInstant(appointment);
  return start !== null && start > new Date();
}

export function canCancelAppointment(appointment) {
  return Boolean(
    appointment &&
      appointment.status === "pending" &&
      (appointment.paymentStatus ?? "unpaid") === "unpaid" &&
      isAppointmentInFuture(appointment),
  );
}

export function formatSlotDate(dateKey) {
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return dateKey;
  }
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
