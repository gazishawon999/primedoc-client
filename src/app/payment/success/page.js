import { Suspense } from "react";
import PaymentResult, { PaymentResultFallback } from "@/components/payments/PaymentResult";

export const metadata = {
  title: "Payment Success",
  description: "Confirming your PrimeDoc payment with the server.",
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResult variant="success" />
    </Suspense>
  );
}
