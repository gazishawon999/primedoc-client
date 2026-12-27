"use client";

import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useInitiatePayment } from "@/hooks/useAppointments";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Starts an SSLCommerz session for an existing pending/unpaid appointment
// and redirects the browser to the gateway. The amount is never sent by
// the client — the backend prices the attempt from the appointment fee.
export default function PayNowButton({
  appointmentId,
  label = "Pay securely",
  className,
  onError,
}) {
  const initiatePayment = useInitiatePayment();

  const handlePay = async () => {
    try {
      const payload = await initiatePayment.mutateAsync(appointmentId);
      const gatewayUrl = payload?.data?.gatewayUrl;
      if (!gatewayUrl) {
        throw new Error("Payment gateway did not return a redirect URL");
      }
      window.location.href = gatewayUrl;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        "Could not start payment. Please try again.";
      toast.error(message);
      onError?.(error, message);
    }
  };

  return (
    <Button
      type="button"
      onClick={handlePay}
      disabled={initiatePayment.isPending}
      className={cn("w-full", className)}
    >
      {initiatePayment.isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : null}
      {initiatePayment.isPending ? "Starting payment…" : label}
    </Button>
  );
}
