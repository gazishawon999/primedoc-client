"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock, CheckCircle2, Loader2, User, Video, Wallet } from "lucide-react";
import PayNowButton from "@/components/payments/PayNowButton";
import { useCreateAppointment } from "@/hooks/useAppointments";
import { formatBDTFee, formatSlotDate, formatSlotTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const MAX_SYMPTOMS_LENGTH = 1000;

export default function BookingDialog({
  doctor,
  slot,
  open,
  onOpenChange,
  onBooked,
  onConflict,
}) {
  const [symptoms, setSymptoms] = useState("");
  const [apiError, setApiError] = useState(null);
  const [bookedAppointment, setBookedAppointment] = useState(null);
  const [paymentError, setPaymentError] = useState(null);
  const createAppointment = useCreateAppointment();
  const isPending = createAppointment.isPending;

  if (!slot || !doctor) {
    return null;
  }

  const handleOpenChange = (next) => {
    if (isPending) return;
    onOpenChange(next);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError(null);

    const trimmedSymptoms = symptoms.trim();
    if (trimmedSymptoms.length > MAX_SYMPTOMS_LENGTH) {
      setApiError("Symptoms must be 1000 characters or fewer.");
      return;
    }

    try {
      // Only slotId (+ optional symptoms) leaves the client. The fee,
      // patient, and status are all derived server-side from the slot.
      const payload = await createAppointment.mutateAsync({
        slotId: slot.id,
        doctorId: doctor.id,
        symptoms: trimmedSymptoms || undefined,
      });
      const appointment = payload?.data;
      toast.success("Appointment booked — it is pending payment");
      // Stay in the dialog for the payment step: the booked appointment
      // remains pending/unpaid until SSLCommerz IPN confirms it.
      setBookedAppointment(appointment);
      setPaymentError(null);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 409) {
        toast.error("This slot was just booked by someone else. Please pick another time.");
        onConflict?.();
        onOpenChange(false);
        return;
      }
      const message =
        error?.response?.data?.message ||
        "Could not complete your booking. Please try again.";
      setApiError(message);
      toast.error(message);
    }
  };

  const isOnline = slot.mode === "online";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>
              {bookedAppointment ? "Appointment booked" : "Confirm your appointment"}
            </DialogTitle>
            <DialogDescription>
              {bookedAppointment
                ? "Your slot is reserved as pending. Complete payment securely to confirm it — or pay later from your dashboard."
                : "Review the details below, then confirm. Payment comes next after your booking is created."}
            </DialogDescription>
          </DialogHeader>

          {bookedAppointment ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border bg-muted/40 p-4">
                <p className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Pending payment · {formatBDTFee(bookedAppointment.fee)}
                </p>
                <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Date</dt>
                    <dd className="mt-0.5 font-medium">{formatSlotDate(slot.date)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Time</dt>
                    <dd className="mt-0.5 font-medium">
                      {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
                    </dd>
                  </div>
                </dl>
              </div>

              {paymentError ? (
                <p
                  role="alert"
                  className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
                >
                  {paymentError} Your booking is saved — you can retry payment
                  or pay later from your dashboard.
                </p>
              ) : null}

              <PayNowButton
                appointmentId={bookedAppointment.id}
                label="Pay securely"
                onError={(_error, message) => setPaymentError(message)}
              />
            </div>
          ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border bg-muted/40 p-4">
              <p className="text-sm text-muted-foreground">Doctor</p>
              <p className="mt-0.5 font-semibold">{doctor.name}</p>
              <p className="text-sm text-muted-foreground">{doctor.specialization}</p>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="mt-0.5 font-medium">{formatSlotDate(slot.date)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Time</dt>
                  <dd className="mt-0.5 font-medium">
                    {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Visit type</dt>
                  <dd className="mt-1">
                    <Badge variant="secondary" className="gap-1.5">
                      {isOnline ? (
                        <Video className="size-3.5" aria-hidden="true" />
                      ) : (
                        <User className="size-3.5" aria-hidden="true" />
                      )}
                      {isOnline ? "Online" : "In-person"}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Consultation fee</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-primary">
                    <Wallet className="size-4" aria-hidden="true" />
                    {formatBDTFee(slot.fee)}
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <label htmlFor="booking-symptoms" className="text-sm font-medium">
                Symptoms or notes <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="booking-symptoms"
                value={symptoms}
                onChange={(event) => setSymptoms(event.target.value)}
                placeholder="Briefly describe what you need help with…"
                maxLength={MAX_SYMPTOMS_LENGTH}
                rows={4}
                className="mt-1.5"
                aria-invalid={Boolean(apiError && symptoms.length > MAX_SYMPTOMS_LENGTH)}
                disabled={isPending}
              />
              <p className="mt-1.5 text-right text-xs text-muted-foreground">
                {symptoms.length}/{MAX_SYMPTOMS_LENGTH}
              </p>
            </div>

            {apiError ? (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
              >
                {apiError}
              </p>
            ) : null}

            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              This reserves the slot right away. Your appointment stays pending
              until payment is completed in the next step.
            </p>
          </div>
          )}

          <DialogFooter className="mt-6">
            {bookedAppointment ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => onBooked?.(bookedAppointment)}
                disabled={isPending}
              >
                Pay later — go to dashboard
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  {isPending ? "Booking…" : "Confirm booking"}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
