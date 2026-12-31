import { Suspense } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata = {
  title: "Get Started",
  description:
    "Create a PrimeDoc patient or Doctor / Operator account to book appointments or offer care.",
};

function RegisterFallback() {
  return (
    <AuthLayout
      title="Create your account"
      description="Join PrimeDoc as a patient or a Doctor / Operator."
    >
      <div className="space-y-4" aria-label="Loading registration form">
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
      </div>
    </AuthLayout>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterFallback />}>
      <RegisterForm />
    </Suspense>
  );
}
