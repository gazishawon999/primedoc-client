import { Suspense } from "react";
import PaymentResult, { PaymentResultFallback } from "@/components/payments/PaymentResult";

export const metadata = {
  title: "Payment Failed",
  description: "Your PrimeDoc payment did not complete. Review the details and try again.",
};

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResult variant="failed" />
    </Suspense>
  );
}
