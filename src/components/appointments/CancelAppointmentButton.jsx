"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useCancelAppointment } from "@/hooks/useAppointments";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CancelAppointmentButton({ appointment, onCancelled, className }) {
  const [confirming, setConfirming] = useState(false);
  const cancelAppointment = useCancelAppointment();
  const isPending = cancelAppointment.isPending;

  const handleCancel = async () => {
    try {
      await cancelAppointment.mutateAsync({
        appointmentId: appointment.id,
        doctorId: appointment.doctorId,
      });
      toast.success("Appointment cancelled — the slot is available again");
      setConfirming(false);
      onCancelled?.();
    } catch (error) {
      const status = error?.response?.status;
      const message =
        status === 409
          ? "This appointment can no longer be cancelled — it may have been paid or already started. Refreshing your appointments…"
          : error?.response?.data?.message ||
            "Could not cancel this appointment. Please try again.";
      toast.error(message);
      setConfirming(false);
      // The mutation already invalidates appointment queries on 409, so
      // dependent views (including this one) re-fetch authoritative state.
    }
  };

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        className={cn("border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive", className)}
        onClick={() => setConfirming(true)}
      >
        Cancel appointment
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
      <p className="text-sm font-medium">
        Cancel this appointment? The slot will be released for other patients.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={handleCancel}
          disabled={isPending}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {isPending ? "Cancelling…" : "Yes, cancel appointment"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setConfirming(false)}
          disabled={isPending}
        >
          Keep appointment
        </Button>
      </div>
    </div>
  );
}
