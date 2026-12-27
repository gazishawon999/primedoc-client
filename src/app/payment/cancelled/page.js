import { Suspense } from "react";
import PaymentResult, { PaymentResultFallback } from "@/components/payments/PaymentResult";

export const metadata = {
  title: "Payment Cancelled",
  description: "Your PrimeDoc payment was cancelled before completion.",
};

export default function PaymentCancelledPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResult variant="cancelled" />
    </Suspense>
  );
}
