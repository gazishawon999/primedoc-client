"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Reveal from "@/components/shared/Reveal";
import { useAdminAppointments } from "@/hooks/useAdmin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_OPTIONS = [
  { value: "all", label: "All payments" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "validated", label: "Validated" },
  { value: "failed", label: "Failed" },
];

const SORT_OPTIONS = [
  { value: "createdAt_desc", label: "Newest first" },
  { value: "createdAt_asc", label: "Oldest first" },
  { value: "date_desc", label: "Date (newest)" },
  { value: "date_asc", label: "Date (oldest)" },
];

function shortId(id) {
  if (!id) return "—";
  const s = String(id);
  return s.length > 10 ? `${s.slice(0, 6)}…${s.slice(-4)}` : s;
}

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}

export default function AdminAppointmentsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("createdAt_desc");
  const [detail, setDetail] = useState(null);

  const params = {
    page,
    limit: 10,
    sort,
    status: status || undefined,
    paymentStatus: paymentStatus || undefined,
    from: from || undefined,
    to: to || undefined,
    search: debouncedSearch || undefined,
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminAppointments(params);

  const appointments = data?.data || [];
  const pagination = data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };

  const clearFilters = () => {
    setStatus("");
    setPaymentStatus("");
    setFrom("");
    setTo("");
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
  };

  const hasFilters = Boolean(status || paymentStatus || from || to || search);

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">Admin dashboard</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Appointment audit</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Read-only oversight of all system appointments across patients and doctors.
        </p>
      </Reveal>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="appt-status">Status</Label>
          <Select value={status || "all"} items={STATUS_OPTIONS} onValueChange={(v) => { setStatus(v === "all" ? "" : v); setPage(1); }}>
            <SelectTrigger id="appt-status" className="mt-1.5 h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="appt-payment">Payment</Label>
          <Select value={paymentStatus || "all"} items={PAYMENT_OPTIONS} onValueChange={(v) => { setPaymentStatus(v === "all" ? "" : v); setPage(1); }}>
            <SelectTrigger id="appt-payment" className="mt-1.5 h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAYMENT_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="appt-from">From</Label>
          <Input id="appt-from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="mt-1.5 h-11" />
        </div>
        <div>
          <Label htmlFor="appt-to">To</Label>
          <Input id="appt-to" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="mt-1.5 h-11" />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-52 flex-1">
          <Label htmlFor="appt-search">Search</Label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="appt-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Patient/doctor name or email…" className="h-11 pl-9" />
          </div>
        </div>
        <div>
          <Label htmlFor="appt-sort">Sort</Label>
          <Select value={sort} items={SORT_OPTIONS} onValueChange={(v) => { setSort(v); setPage(1); }}>
            <SelectTrigger id="appt-sort" className="mt-1.5 h-11 w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button type="button" onClick={() => { setDebouncedSearch(search.trim()); setPage(1); }} disabled={isFetching}>
          <Search className="size-4" aria-hidden="true" />
          Apply
        </Button>
        {hasFilters ? (
          <Button type="button" variant="outline" onClick={clearFilters}>
            <X className="size-4" aria-hidden="true" />
            Clear
          </Button>
        ) : null}
      </div>

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {isLoading ? "Loading appointments…" : `${pagination.total} ${pagination.total === 1 ? "appointment" : "appointments"} found`}
        {isFetching && !isLoading ? " · Updating…" : ""}
      </p>

      {isError ? (
        <div role="alert" className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <TriangleAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load appointments</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message || "We could not load appointments right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          <span className="sr-only">Loading appointments…</span>
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
        </div>
      ) : appointments.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
          <h2 className="font-semibold">{hasFilters ? "No appointments match these filters" : "No appointments yet"}</h2>
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-2xl border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">ID</th>
                  <th className="text-left px-4 py-3 font-semibold">Patient</th>
                  <th className="text-left px-4 py-3 font-semibold">Doctor</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Dept/Spec</th>
                  <th className="text-left px-4 py-3 font-semibold">Date & Time</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Fee/Mode</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Payment</th>
                  <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Created</th>
                  <th className="text-right px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-mono text-xs">{shortId(a.id)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{a.patient?.name || "—"}</div>
                      <div className="text-xs text-muted-foreground">{a.patient?.email || ""}</div>
                    </td>
                    <td className="px-4 py-3">{a.doctor?.name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{[a.department, a.specialization].filter(Boolean).join(" · ") || "—"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{a.date} {a.startTime}{a.endTime ? `–${a.endTime}` : ""}</td>
                    <td className="px-4 py-3 hidden sm:table-cell">{a.fee != null ? `${a.fee} BDT` : "—"} · {a.mode || "—"}</td>
                    <td className="px-4 py-3"><Badge variant="outline">{a.status}</Badge></td>
                    <td className="px-4 py-3"><Badge variant="secondary">{a.paymentStatus}</Badge></td>
                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{formatDateTime(a.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button type="button" variant="outline" size="sm" onClick={() => setDetail(a)}>View</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 ? (
            <nav aria-label="Appointment pages" className="mt-8 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={pagination.page <= 1} onClick={() => setPage((v) => Math.max(1, v - 1))}>
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button variant="outline" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((v) => v + 1)}>
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      )}

      <Dialog open={Boolean(detail)} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="sm:max-w-lg">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle>Appointment details</DialogTitle>
                <DialogDescription>Read-only audit view. No actions available.</DialogDescription>
              </DialogHeader>
              <div className="mt-2 space-y-2 text-sm">
                <div><span className="text-muted-foreground">ID:</span> <span className="font-mono">{detail.id}</span></div>
                <div><span className="text-muted-foreground">Patient:</span> {detail.patient?.name || "—"} ({detail.patient?.email || "—"})</div>
                <div><span className="text-muted-foreground">Doctor:</span> {detail.doctor?.name || "—"}</div>
                <div><span className="text-muted-foreground">Department:</span> {detail.department || "—"}</div>
                <div><span className="text-muted-foreground">Specialization:</span> {detail.specialization || "—"}</div>
                <div><span className="text-muted-foreground">Date:</span> {detail.date}</div>
                <div><span className="text-muted-foreground">Time:</span> {detail.startTime}{detail.endTime ? ` – ${detail.endTime}` : ""}</div>
                <div><span className="text-muted-foreground">Fee:</span> {detail.fee != null ? `${detail.fee} BDT` : "—"}</div>
                <div><span className="text-muted-foreground">Mode:</span> {detail.mode || "—"}</div>
                <div><span className="text-muted-foreground">Status:</span> {detail.status}</div>
                <div><span className="text-muted-foreground">Payment:</span> {detail.paymentStatus}</div>
                <div><span className="text-muted-foreground">Created:</span> {formatDateTime(detail.createdAt)}</div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDetail(null)}>Close</Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
