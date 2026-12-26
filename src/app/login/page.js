import { Suspense } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = {
  title: "Login",
  description:
    "Sign in to your PrimeDoc account to manage appointments, payments, and your profile.",
};

function LoginFallback() {
  return (
    <AuthLayout title="Welcome back" description="Sign in to continue to PrimeDoc.">
      <div className="space-y-4" aria-label="Loading login form">
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}
