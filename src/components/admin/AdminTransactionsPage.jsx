"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Reveal from "@/components/shared/Reveal";
import { useAdminPayments } from "@/hooks/useAdmin";
import {
  formatBDTFee,
  formatDepartmentName,
  formatSlotDate,
  formatSlotTime,
} from "@/lib/format";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

// Mirrors the backend attempt-status enum (validators/adminPayments.js).
const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "validated", label: "Validated" },
  { value: "session_created", label: "Session Created" },
  { value: "initiating", label: "Initiating" },
  { value: "initiation_failed", label: "Initiation Failed" },
  { value: "superseded", label: "Superseded" },
  { value: "manual_hold", label: "Manual Hold" },
  { value: "validated_conflict", label: "Validated Conflict" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
  { value: "unattempted", label: "Unattempted" },
];

const SORT_OPTIONS = [
  { value: "createdAt_desc", label: "Newest first" },
  { value: "createdAt_asc", label: "Oldest first" },
];

// validated is the only success state; manual_hold and validated_conflict
// are deliberately NOT emerald — money may be involved but the payment is
// not a plain success.
const STATUS_STYLES = {
  validated: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  session_created: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
  initiating: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  initiation_failed: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
  failed: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
  validated_conflict: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
  manual_hold: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200",
  superseded: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
  unattempted: "bg-muted text-muted-foreground",
};

function humanizeStatus(status) {
  if (!status) return "Unknown";
  return status
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function PaymentStatusBadge({ status }) {
  return (
    <Badge variant="outline" className={cn(STATUS_STYLES[status] || STATUS_STYLES.superseded)}>
      {humanizeStatus(status)}
    </Badge>
  );
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getInitials(name) {
  return (
    (name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

export default function AdminTransactionsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [status, setStatus] = useState(() => searchParams.get("status") || "");
  const [from, setFrom] = useState(() => searchParams.get("from") || "");
  const [to, setTo] = useState(() => searchParams.get("to") || "");
  const [sort, setSort] = useState(() => searchParams.get("sort") || "createdAt_desc");
  const [page, setPage] = useState(() => {
    const parsed = Number.parseInt(searchParams.get("page") || "1", 10);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
  });
  const [searchInput, setSearchInput] = useState(() => searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get("search") || "",
  );
  const [detailPayment, setDetailPayment] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const lastWrittenRef = useRef(searchParams.toString());
  useEffect(() => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (sort !== "createdAt_desc") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    if (query !== lastWrittenRef.current) {
      lastWrittenRef.current = query;
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }, [status, from, to, sort, page, debouncedSearch, pathname, router]);

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminPayments({
    status: status || undefined,
    from: from || undefined,
    to: to || undefined,
    search: debouncedSearch || undefined,
    sort,
    page,
    limit: 10,
  });

  const payments = data?.data || [];
  const pagination = data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const hasFilters = Boolean(
    status || from || to || debouncedSearch || sort !== "createdAt_desc",
  );

  const clearFilters = () => {
    setStatus("");
    setFrom("");
    setTo("");
    setSort("createdAt_desc");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  const applyFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const handleRetry = async () => {
    try {
      await refetch();
    } catch {
      toast.error("Could not refresh transactions. Please try again.");
    }
  };

  const appointment = detailPayment?.appointment;
  const detailPatient = detailPayment?.patient;
  const detailDoctor = detailPayment?.doctor;

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Admin dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Transaction audit</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Every SSLCommerz sandbox payment attempt across the platform —
          including failed and superseded attempts, exactly as recorded.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <Label htmlFor="admin-payment-search">Search</Label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="admin-payment-search"
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                  setPage(1);
                }}
                placeholder="Transaction ID, patient or doctor…"
                className="h-11 pl-9"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="admin-payment-status">Status</Label>
            <Select
              value={status || "all"}
              items={STATUS_FILTER_OPTIONS}
              onValueChange={(value) => applyFilter(setStatus)(value === "all" ? "" : value)}
            >
              <SelectTrigger id="admin-payment-status" className="mt-1.5 h-11 w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="admin-payment-from">From</Label>
            <Input
              id="admin-payment-from"
              type="date"
              value={from}
              onChange={(event) => applyFilter(setFrom)(event.target.value)}
              className="mt-1.5 h-11 w-44"
            />
          </div>
          <div>
            <Label htmlFor="admin-payment-to">To</Label>
            <Input
              id="admin-payment-to"
              type="date"
              value={to}
              onChange={(event) => applyFilter(setTo)(event.target.value)}
              className="mt-1.5 h-11 w-44"
            />
          </div>
          <div>
            <Label htmlFor="admin-payment-sort">Sort</Label>
            <Select value={sort} items={SORT_OPTIONS} onValueChange={applyFilter(setSort)}>
              <SelectTrigger id="admin-payment-sort" className="mt-1.5 h-11 w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {hasFilters ? (
            <Button type="button" variant="outline" onClick={clearFilters}>
              <X className="size-4" aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>
      </Reveal>

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {isLoading
          ? "Loading transactions…"
          : `${pagination.total} ${pagination.total === 1 ? "transaction" : "transactions"} found`}
        {isFetching && !isLoading ? " · Updating…" : ""}
      </p>

      {isError ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <TriangleAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load transactions</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message || "We could not load the transactions right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={handleRetry}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          <span className="sr-only">Loading transactions…</span>
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
          <h2 className="font-semibold">
            {hasFilters ? "No transactions match these filters" : "No transactions yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {hasFilters
              ? "Try a different status, date range, or search term."
              : "Payment attempts will appear here once patients start paying for appointments."}
          </p>
          {hasFilters ? (
            <Button variant="outline" className="mt-5" onClick={clearFilters}>
              <X className="size-4" aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-2xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      <p className="max-w-44 truncate font-mono text-xs" title={payment.tranId || undefined}>
                        {payment.tranId || "—"}
                      </p>
                    </TableCell>
                    <TableCell>
                      {payment.patient ? (
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary"
                          >
                            {getInitials(payment.patient.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{payment.patient.name || "Unnamed patient"}</p>
                            <p className="truncate text-sm text-muted-foreground">{payment.patient.email}</p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Unknown patient</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {payment.doctor?.name || payment.appointment?.doctorName ? (
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {payment.doctor?.name || payment.appointment?.doctorName}
                          </p>
                          {payment.appointment?.specialization ? (
                            <p className="truncate text-sm text-muted-foreground">
                              {payment.appointment.specialization}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Unknown doctor</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {formatBDTFee(payment.amountBDT)}
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(payment.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDetailPayment(payment)}
                        aria-label={`View transaction ${payment.tranId || ""}`}
                      >
                        <Eye className="size-4" aria-hidden="true" />
                        <span className="hidden sm:inline">Details</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {pagination.totalPages > 1 ? (
            <nav aria-label="Transaction list pages" className="mt-8 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      )}

      {/* Transaction details (read-only) */}
      <Dialog open={Boolean(detailPayment)} onOpenChange={(open) => !open && setDetailPayment(null)}>
        {detailPayment ? (
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Transaction details</DialogTitle>
              <DialogDescription className="font-mono text-xs break-all">
                {detailPayment.tranId || "No transaction ID recorded"}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-2 space-y-5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <PaymentStatusBadge status={detailPayment.status} />
                <span className="font-semibold text-primary">
                  {formatBDTFee(detailPayment.amountBDT)}
                  {detailPayment.currency ? ` ${detailPayment.currency}` : ""}
                </span>
              </div>

              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Failure code</dt>
                  <dd className="mt-1 font-medium">{detailPayment.failureCode || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Last gateway status</dt>
                  <dd className="mt-1 font-medium">{detailPayment.lastGatewayStatus || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="mt-1 font-medium">{formatDateTime(detailPayment.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Last updated</dt>
                  <dd className="mt-1 font-medium">{formatDateTime(detailPayment.updatedAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Validated at</dt>
                  <dd className="mt-1 font-medium">{formatDateTime(detailPayment.validatedAt)}</dd>
                </div>
              </dl>

              <div>
                <h3 className="font-semibold">People</h3>
                <dl className="mt-2 grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Patient</dt>
                    <dd className="mt-1 font-medium">
                      {detailPatient ? (
                        <>
                          {detailPatient.name || "Unnamed patient"}
                          <span className="block text-xs font-normal text-muted-foreground">
                            {detailPatient.email}
                          </span>
                        </>
                      ) : (
                        "Unknown patient (record unavailable)"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Doctor</dt>
                    <dd className="mt-1 font-medium">
                      {detailDoctor?.name || appointment?.doctorName || "Unknown doctor"}
                      {appointment?.specialization ? (
                        <span className="block text-xs font-normal text-muted-foreground">
                          {appointment.specialization}
                          {appointment.doctorName && detailDoctor?.name !== appointment.doctorName
                            ? ` · ${appointment.doctorName}`
                            : ""}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="font-semibold">Linked appointment</h3>
                {appointment ? (
                  <div className="mt-2 rounded-xl bg-muted/50 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="capitalize">{appointment.status?.replaceAll("-", " ")}</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="capitalize">{appointment.paymentStatus} payment</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {appointment.doctorName}
                      {appointment.specialization ? ` · ${appointment.specialization}` : ""}
                      {appointment.department ? ` · ${formatDepartmentName(appointment.department)}` : ""}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {formatSlotDate(appointment.date)} · {formatSlotTime(appointment.startTime)}
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-muted-foreground">
                    Linked appointment record unavailable.
                  </p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDetailPayment(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
