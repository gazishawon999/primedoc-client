"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  ShieldAlert,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import Container from "@/components/layout/Container";
import PayNowButton from "./PayNowButton";
import { usePaymentStatus } from "@/hooks/useAppointments";
import { formatBDTFee, formatSlotDate, formatSlotTime } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 2000;
const MAX_POLL_MS = 30000;

const TERMINAL_FAILURE_STATUSES = [
  "failed",
  "cancelled",
  "expired",
  "unattempted",
  "initiation_failed",
];

// The redirect parameters are never proof of payment: only the backend
// payment-status state (driven by verified IPN) decides the outcome.
function classifyPayment(statusData) {
  if (!statusData) return "pending";
  const { appointmentStatus, paymentStatus, latestPayment } = statusData;

  if (paymentStatus === "paid" && appointmentStatus === "confirmed") {
    return "success";
  }
  if (
    latestPayment?.status === "manual_hold" ||
    latestPayment?.status === "validated_conflict"
  ) {
    return "review";
  }
  if (appointmentStatus === "cancelled") {
    return "cancelled";
  }
  if (TERMINAL_FAILURE_STATUSES.includes(latestPayment?.status)) {
    return "failed";
  }
  return "pending";
}

const STATE_UI = {
  pending: {
    icon: Loader2,
    iconClass: "bg-accent text-primary",
    title: "Verifying your payment…",
    text: "",
  },
  success: {
    icon: CheckCircle2,
    iconClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    title: "Payment confirmed",
    text: "Your payment is verified and your appointment is confirmed. A receipt will be available from your appointment details.",
  },
  review: {
    icon: ShieldAlert,
    iconClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    title: "Payment under review",
    text: "We received and verified your payment, but it needs a manual review before the appointment can be confirmed. Please keep your transaction reference and check your dashboard later.",
  },
  failed: {
    icon: XCircle,
    iconClass: "bg-destructive/10 text-destructive",
    title: "Payment did not go through",
    text: "No charge was confirmed for this attempt. Your appointment is still booked as pending — you can try paying again.",
  },
  cancelled: {
    icon: XCircle,
    iconClass: "bg-destructive/10 text-destructive",
    title: "Appointment cancelled",
    text: "This appointment is cancelled, so no payment will be confirmed for it.",
  },
  timeout: {
    icon: Clock,
    iconClass: "bg-accent text-primary",
    title: "Still verifying your payment",
    text: "The gateway has not confirmed this payment yet. It may still arrive shortly — please check your dashboard in a few minutes before paying again.",
  },
};

export default function PaymentResult({ variant }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const appointmentId = searchParams.get("appointmentId") || "";
  const tranId = searchParams.get("tranId") || "";

  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const timedOut = now - startedAt >= MAX_POLL_MS;

  const { data, isLoading, isError, error, refetch } = usePaymentStatus(appointmentId, {
    enabled: Boolean(appointmentId) && !timedOut,
    refetchInterval: (query) =>
      classifyPayment(query.state.data?.data) === "pending" ? POLL_INTERVAL_MS : false,
  });

  const statusData = data?.data;
  const classification = classifyPayment(statusData);
  const effectiveState =
    classification === "pending" && timedOut ? "timeout" : classification;
  const ui = STATE_UI[effectiveState];

  const dashboardLink = (
    <Link href="/dashboard/patient" className={cn(buttonVariants({ variant: "outline" }))}>
      Go to your dashboard
    </Link>
  );

  let content;

  if (!appointmentId) {
    const Icon = effectiveState === "success" ? CheckCircle2 : XCircle;
    content = (
      <div className="mx-auto max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          {variant === "success" ? "Return received" : "Payment result unavailable"}
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          We could not identify the appointment from this return link. Open
          your dashboard to see your latest appointment and payment status.
        </p>
        <div className="mt-8">{dashboardLink}</div>
      </div>
    );
  } else if (isLoading && !statusData) {
    content = (
      <div className="mx-auto max-w-md" aria-busy="true">
        <span className="sr-only">Checking your payment status…</span>
        <Skeleton className="mx-auto size-14 rounded-2xl" />
        <Skeleton className="mx-auto mt-6 h-8 w-56 max-w-full" />
        <Skeleton className="mx-auto mt-3 h-4 w-80 max-w-full" />
        <Skeleton className="mx-auto mt-8 h-11 w-44" />
      </div>
    );
  } else if (isError) {
    const status = error?.response?.status;
    const callbackPath = `${pathname}?${searchParams.toString()}`;
    content = (
      <div role="alert" className="mx-auto max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <TriangleAlert className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          {status === 401 ? "Sign in to view your payment" : "Could not verify payment status"}
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          {status === 401
            ? "Please sign in with the patient account that made this booking to see its confirmed status here."
            : error?.response?.data?.message ||
              "We could not load the latest payment status. Please try again."}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {status === 401 ? (
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(callbackPath)}`}
              className={cn(buttonVariants())}
            >
              Sign in
            </Link>
          ) : (
            <Button onClick={() => refetch()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          )}
          {dashboardLink}
        </div>
      </div>
    );
  } else {
    const Icon = ui.icon;
    const isPending = effectiveState === "pending";
    const latest = statusData?.latestPayment;

    content = (
      <div className="mx-auto max-w-md text-center">
        <span
          className={cn(
            "mx-auto flex size-14 items-center justify-center rounded-2xl",
            ui.iconClass,
          )}
        >
          {isPending ? (
            <Loader2 className="size-7 animate-spin" aria-hidden="true" />
          ) : (
            <Icon className="size-7" aria-hidden="true" />
          )}
        </span>

        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          {isPending ? "Verifying your payment…" : ui.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          {isPending
            ? "The gateway return can arrive before our server confirmation. We are checking with the backend — please keep this page open for a few seconds."
            : ui.text}
        </p>

        <dl className="mx-auto mt-6 max-w-sm space-y-2 rounded-2xl border bg-card p-4 text-left text-sm">
          {statusData?.fee != null ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-medium">{formatBDTFee(statusData.fee)}</dd>
            </div>
          ) : null}
          {statusData?.paidAt ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Paid at</dt>
              <dd className="font-medium">
                {formatSlotDate(String(statusData.paidAt).slice(0, 10))} ·{" "}
                {formatSlotTime(String(statusData.paidAt).slice(11, 16))}
              </dd>
            </div>
          ) : null}
          {tranId || statusData?.paymentId ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Transaction</dt>
              <dd className="max-w-44 truncate font-mono text-xs">
                {statusData?.paymentId || tranId}
              </dd>
            </div>
          ) : null}
          {latest?.status ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Payment state</dt>
              <dd className="font-medium capitalize">{latest.status.replaceAll("_", " ")}</dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {effectiveState === "failed" &&
          statusData?.appointmentStatus === "pending" &&
          statusData?.paymentStatus === "unpaid" ? (
            <PayNowButton appointmentId={appointmentId} label="Try paying again" className="sm:w-auto" />
          ) : null}
          {effectiveState === "timeout" ? (
            <Button
              onClick={() => {
                setStartedAt(Date.now());
                setNow(Date.now());
                refetch();
              }}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Check again
            </Button>
          ) : null}
          {dashboardLink}
        </div>
      </div>
    );
  }

  return (
    <Container className="py-16 sm:py-24">
      <span className="sr-only" aria-live="polite">
        {effectiveState === "pending" ? "Waiting for payment confirmation" : ""}
      </span>
      {content}
    </Container>
  );
}

export function PaymentResultFallback() {
  return (
    <Container className="py-16 sm:py-24">
      <div className="mx-auto max-w-md" aria-busy="true">
        <span className="sr-only">Loading payment result…</span>
        <Skeleton className="mx-auto size-14 rounded-2xl" />
        <Skeleton className="mx-auto mt-6 h-8 w-56 max-w-full" />
        <Skeleton className="mx-auto mt-3 h-4 w-80 max-w-full" />
        <Skeleton className="mx-auto mt-8 h-11 w-44" />
      </div>
    </Container>
  );
}
