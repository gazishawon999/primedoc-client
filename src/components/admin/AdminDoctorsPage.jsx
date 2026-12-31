"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  ShieldOff,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import Reveal from "@/components/shared/Reveal";
import { useDepartments } from "@/hooks/useDoctors";
import {
  useAdminDoctors,
  useAdminDoctorDocuments,
  useApproveDoctor,
  useReactivateDoctor,
  useRejectDoctor,
  useSuspendDoctor,
} from "@/hooks/useAdmin";
import { formatBDTFee, formatDepartmentName } from "@/lib/format";
import { downloadAdminDoctorDocument } from "@/hooks/useAdmin";
import { formatDocumentKind, formatDocumentSize, formatDocumentType, formatDocumentUploadedAt, triggerBlobDownload } from "@/lib/doctorDocuments";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
];

const SORT_OPTIONS = [
  { value: "createdAt_asc", label: "Oldest first" },
  { value: "createdAt_desc", label: "Newest first" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
];

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  verified: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  rejected: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
  suspended: "bg-muted text-muted-foreground",
};

const DECISION_LABELS = {
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
  reactivated: "Reactivated",
};

function VerificationStatusBadge({ status }) {
  return (
    <Badge variant="outline" className={cn("capitalize", STATUS_STYLES[status])}>
      {status}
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

const rejectSchema = z.object({
  reason: z
    .string()
    .refine((value) => value.trim().length >= 1, "A reason is required")
    .refine((value) => value.trim().length <= 500, "Reason must be 500 characters or fewer"),
});

const CONFIRM_COPY = {
  approve: {
    title: "Approve this doctor?",
    description:
      "Approving publishes this profile in the public catalog, where patients can find and book the doctor.",
    actionLabel: "Approve doctor",
    successMessage: "Doctor approved",
  },
  suspend: {
    title: "Suspend this doctor?",
    description:
      "Suspension removes this doctor from the public catalog and prevents new bookings. Existing appointments are not cancelled.",
    actionLabel: "Suspend doctor",
    successMessage: "Doctor suspended",
  },
  reactivate: {
    title: "Reactivate this doctor?",
    description:
      "Reactivation restores verified status and public visibility in the catalog.",
    actionLabel: "Reactivate doctor",
    successMessage: "Doctor reactivated",
  },
};

export default function AdminDoctorsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [status, setStatus] = useState(() => searchParams.get("status") || "");
  const [department, setDepartment] = useState(() => searchParams.get("department") || "");
  const [sort, setSort] = useState(() => searchParams.get("sort") || "createdAt_asc");
  const [page, setPage] = useState(() => {
    const parsed = Number.parseInt(searchParams.get("page") || "1", 10);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
  });
  const [searchInput, setSearchInput] = useState(() => searchParams.get("search") || "");
  const [specializationInput, setSpecializationInput] = useState(
    () => searchParams.get("specialization") || "",
  );
  const [debounced, setDebounced] = useState({
    search: searchParams.get("search") || "",
    specialization: searchParams.get("specialization") || "",
  });

  const [detailDoctor, setDetailDoctor] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [rejectDoctor, setRejectDoctor] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced({ search: searchInput.trim(), specialization: specializationInput.trim() });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, specializationInput]);

  // Keep the URL shareable in sync with the active filters (local state is
  // seeded from the URL on load; writes here make filters bookmarkable).
  const lastWrittenRef = useRef(searchParams.toString());
  useEffect(() => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (debounced.search) params.set("search", debounced.search);
    if (department) params.set("department", department);
    if (debounced.specialization) params.set("specialization", debounced.specialization);
    if (sort !== "createdAt_asc") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    if (query !== lastWrittenRef.current) {
      lastWrittenRef.current = query;
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }, [status, department, sort, page, debounced, pathname, router]);

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminDoctors({
    verificationStatus: status || undefined,
    search: debounced.search || undefined,
    department: department || undefined,
    specialization: debounced.specialization || undefined,
    sort,
    page,
    limit: 10,
  });
  const { data: departmentsData, isLoading: departmentsLoading } = useDepartments();
  const departments = departmentsData?.data || [];

  const approveDoctor = useApproveDoctor();
  const rejectDoctorMutation = useRejectDoctor();
  const suspendDoctor = useSuspendDoctor();
  const reactivateDoctor = useReactivateDoctor();

  const doctors = data?.data || [];
  const pagination = data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const hasFilters = Boolean(status || department || sort !== "createdAt_asc" || debounced.search || debounced.specialization);
  const anyPending =
    approveDoctor.isPending ||
    rejectDoctorMutation.isPending ||
    suspendDoctor.isPending ||
    reactivateDoctor.isPending;

  const {
    register,
    handleSubmit,
    reset: resetRejectForm,
    formState: { errors: rejectErrors, isSubmitting: rejectSubmitting },
  } = useForm({
    resolver: zodResolver(rejectSchema),
    defaultValues: { reason: "" },
  });

  const clearFilters = () => {
    setStatus("");
    setDepartment("");
    setSort("createdAt_asc");
    setSearchInput("");
    setSpecializationInput("");
    setDebounced({ search: "", specialization: "" });
    setPage(1);
  };

  const applyFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const isPendingFor = (doctorId) =>
    (approveDoctor.isPending && approveDoctor.variables?.doctorId === doctorId) ||
    (rejectDoctorMutation.isPending && rejectDoctorMutation.variables?.doctorId === doctorId) ||
    (suspendDoctor.isPending && suspendDoctor.variables?.doctorId === doctorId) ||
    (reactivateDoctor.isPending && reactivateDoctor.variables?.doctorId === doctorId);

  const handleDecisionError = (decisionError) => {
    const httpStatus = decisionError?.response?.status;
    const message =
      httpStatus === 409
        ? decisionError?.response?.data?.message ||
          "This doctor's status has changed. Refreshing the latest list…"
        : decisionError?.response?.data?.message || "Could not update this doctor. Please try again.";
    toast.error(message);
    if (httpStatus === 409) {
      setConfirmAction(null);
      setRejectDoctor(null);
      setDetailDoctor(null);
      resetRejectForm({ reason: "" });
    }
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    const { kind, doctor } = confirmAction;
    try {
      if (kind === "approve") await approveDoctor.mutateAsync({ doctorId: doctor.id });
      else if (kind === "suspend") await suspendDoctor.mutateAsync({ doctorId: doctor.id });
      else await reactivateDoctor.mutateAsync({ doctorId: doctor.id });
      toast.success(CONFIRM_COPY[kind].successMessage);
      setConfirmAction(null);
      setDetailDoctor(null);
    } catch (decisionError) {
      handleDecisionError(decisionError);
    }
  };

  const onRejectSubmit = async (values) => {
    if (!rejectDoctor) return;
    try {
      await rejectDoctorMutation.mutateAsync({
        doctorId: rejectDoctor.id,
        reason: values.reason.trim(),
      });
      toast.success("Doctor rejected");
      setRejectDoctor(null);
      setDetailDoctor(null);
      resetRejectForm({ reason: "" });
    } catch (decisionError) {
      handleDecisionError(decisionError);
    }
  };

  const renderActions = (doctor, { showDetails = true } = {}) => {
    const pending = isPendingFor(doctor.id);
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {showDetails ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={anyPending}
            onClick={() => setDetailDoctor(doctor)}
            aria-label={`Review ${doctor.name}`}
          >
            <Eye className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Review</span>
          </Button>
        ) : null}
        {doctor.verificationStatus === "pending" ? (
          <>
            <Button
              type="button"
              size="sm"
              disabled={anyPending}
              onClick={() => setConfirmAction({ kind: "approve", doctor })}
            >
              {pending && approveDoctor.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Approve</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={anyPending}
              onClick={() => setRejectDoctor(doctor)}
            >
              {pending && rejectDoctorMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <XCircle className="size-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Reject</span>
            </Button>
          </>
        ) : null}
        {doctor.verificationStatus === "verified" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={anyPending}
            onClick={() => setConfirmAction({ kind: "suspend", doctor })}
          >
            {pending && suspendDoctor.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldOff className="size-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Suspend</span>
          </Button>
        ) : null}
        {doctor.verificationStatus === "suspended" ? (
          <Button
            type="button"
            size="sm"
            disabled={anyPending}
            onClick={() => setConfirmAction({ kind: "reactivate", doctor })}
          >
            {pending && reactivateDoctor.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <BadgeCheck className="size-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Reactivate</span>
          </Button>
        ) : null}
      </div>
    );
  };

  const {
    data: adminDocsData,
    isLoading: adminDocsLoading,
    isError: adminDocsError,
    refetch: refetchAdminDocs,
  } = useAdminDoctorDocuments(detailDoctor?.id);
  const adminDocs = Array.isArray(adminDocsData?.data) ? adminDocsData.data : [];
  const meta = detailDoctor?.verificationMeta;
  const history = detailDoctor?.verificationHistory || [];
  const [docDownloadPending, setDocDownloadPending] = useState(false);

  const handleDocDownload = async (kind, mode = "download") => {
    if (!detailDoctor || docDownloadPending) return;
    setDocDownloadPending(true);
    try {
      const result = await downloadAdminDoctorDocument({
        doctorId: detailDoctor.id,
        kind,
      });
      if (mode === "download") {
        triggerBlobDownload(result.blob, result.filename);
        toast.success(`${formatDocumentKind(kind)} downloaded`);
      } else {
        const objectUrl = URL.createObjectURL(result.blob);
        const viewWindow = window.open(objectUrl, "_blank", "noopener");
        if (!viewWindow) {
          // Fallback if popups are blocked: download the file instead.
          triggerBlobDownload(result.blob, result.filename);
          toast.success(`${formatDocumentKind(kind)} downloaded`);
        }
        setDocDownloadPending(false);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
        toast.success(`${formatDocumentKind(kind)} opened`);
      }
    } catch (downloadError) {
      const status = downloadError?.response?.status;
      let message =
        status === 404
          ? "Document not found."
          : status === 403
            ? "You do not have permission to view this document."
            : "Could not download this document. Please try again.";
      toast.error(message);
    } finally {
      setDocDownloadPending(false);
    }
  };

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Admin dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Doctor management</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Review submitted doctor profiles, approve or reject applications,
          and suspend or reactivate verified specialists.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <Label htmlFor="admin-doctor-search">Search</Label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="admin-doctor-search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search name or specialization…"
                className="h-11 pl-9"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="admin-doctor-status">Status</Label>
            <Select
              value={status || "all"}
              items={STATUS_OPTIONS}
              onValueChange={(value) => applyFilter(setStatus)(value === "all" ? "" : value)}
            >
              <SelectTrigger id="admin-doctor-status" className="mt-1.5 h-11 w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="admin-doctor-department">Department</Label>
            <Select
              value={department || "all"}
              items={[{ value: "all", label: "All departments" }, ...departments.map((dept) => ({ value: dept.slug, label: dept.name }))]}
              onValueChange={(value) => applyFilter(setDepartment)(value === "all" ? "" : value)}
              disabled={departmentsLoading}
            >
              <SelectTrigger id="admin-doctor-department" className="mt-1.5 h-11 w-44">
                <SelectValue placeholder={departmentsLoading ? "Loading…" : "All departments"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.slug}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="admin-doctor-specialization">Specialization</Label>
            <Input
              id="admin-doctor-specialization"
              value={specializationInput}
              onChange={(event) => setSpecializationInput(event.target.value)}
              placeholder="Exact match…"
              className="mt-1.5 h-11 w-44"
            />
          </div>
          <div>
            <Label htmlFor="admin-doctor-sort">Sort</Label>
            <Select value={sort} items={SORT_OPTIONS} onValueChange={applyFilter(setSort)}>
              <SelectTrigger id="admin-doctor-sort" className="mt-1.5 h-11 w-44">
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
          ? "Loading doctor profiles…"
          : `${pagination.total} ${pagination.total === 1 ? "profile" : "profiles"} found`}
        {isFetching && !isLoading ? " · Updating…" : ""}
      </p>

      {isError ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <TriangleAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load doctor profiles</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message || "We could not load the profiles right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          <span className="sr-only">Loading doctor profiles…</span>
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
          <h2 className="font-semibold">
            {hasFilters ? "No doctors match these filters" : "No doctor profiles yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {hasFilters
              ? "Try a different status, department, or search term."
              : "Submitted doctor profiles will appear here for review."}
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
                  <TableHead>Doctor</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctors.map((doctor) => (
                  <TableRow key={doctor.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary"
                        >
                          {getInitials(doctor.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{doctor.name}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {doctor.specialization}
                            {doctor.clinicName ? ` · ${doctor.clinicName}` : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{formatDepartmentName(doctor.department)}</TableCell>
                    <TableCell>{formatBDTFee(doctor.consultationFee)}</TableCell>
                    <TableCell>
                      <VerificationStatusBadge status={doctor.verificationStatus} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(doctor.createdAt)}</TableCell>
                    <TableCell className="text-right">{renderActions(doctor)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {pagination.totalPages > 1 ? (
            <nav aria-label="Doctor list pages" className="mt-8 flex items-center justify-center gap-3">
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

      {/* Review dialog */}
      <Dialog open={Boolean(detailDoctor)} onOpenChange={(open) => !open && setDetailDoctor(null)}>
        {detailDoctor ? (
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{detailDoctor.name}</DialogTitle>
              <DialogDescription>
                {[detailDoctor.specialization, detailDoctor.clinicName]
                  .filter(Boolean)
                  .join(" · ")}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-2 space-y-5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <VerificationStatusBadge status={detailDoctor.verificationStatus} />
                <span className="text-muted-foreground">
                  Submitted {formatDateTime(detailDoctor.createdAt)}
                </span>
              </div>

              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Department</dt>
                  <dd className="mt-1 font-medium">{formatDepartmentName(detailDoctor.department)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Consultation fee</dt>
                  <dd className="mt-1 font-medium">{formatBDTFee(detailDoctor.consultationFee)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Experience</dt>
                  <dd className="mt-1 font-medium">{detailDoctor.experienceYears} years</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Location</dt>
                  <dd className="mt-1 font-medium">{detailDoctor.location || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Consultation modes</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {detailDoctor.availability?.modes?.length ? (
                      detailDoctor.availability.modes.map((mode) => (
                        <Badge key={mode} variant="secondary" className="capitalize">
                          {mode === "online" ? "Online" : "In-person"}
                        </Badge>
                      ))
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Availability note</dt>
                  <dd className="mt-1 font-medium">{detailDoctor.availability?.note || "—"}</dd>
                </div>
              </dl>

              {detailDoctor.qualifications?.length ? (
                <div>
                  <h3 className="font-semibold">Qualifications</h3>
                  <ul className="mt-2 space-y-1.5">
                    {detailDoctor.qualifications.map((qualification, index) => (
                      <li key={index} className="rounded-xl bg-muted/50 px-4 py-2.5">
                        <span className="font-medium">{qualification.degree}</span>
                        <span className="text-muted-foreground"> · {qualification.institution}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {detailDoctor.bio ? (
                <div>
                  <h3 className="font-semibold">Bio</h3>
                  <p className="mt-1 leading-relaxed whitespace-pre-line text-muted-foreground">
                    {detailDoctor.bio}
                  </p>
                </div>
              ) : null}

              {meta?.decision ? (
                <div>
                  <h3 className="font-semibold">Latest review</h3>
                  <p className="mt-1 text-muted-foreground">
                    {DECISION_LABELS[meta.decision] || meta.decision}
                    {meta.reviewedAt ? ` · ${formatDateTime(meta.reviewedAt)}` : ""}
                    {meta.reason ? ` — “${meta.reason}”` : ""}
                  </p>
                </div>
              ) : null}

              {history.length ? (
                <div>
                  <h3 className="font-semibold">Verification history</h3>
                  <ul className="mt-2 space-y-1.5">
                    {history.map((entry, index) => (
                      <li
                        key={`${entry.decision}-${entry.reviewedAt}-${index}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 px-4 py-2.5"
                      >
                        <span className="capitalize">
                          {DECISION_LABELS[entry.decision] || entry.decision}
                          {entry.reason ? <span className="text-muted-foreground"> — “{entry.reason}”</span> : null}
                        </span>
                        <span className="text-muted-foreground">{formatDateTime(entry.reviewedAt)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div>
                <h3 className="font-semibold">License &amp; Certificates</h3>
                {adminDocsLoading ? (
                  <div className="mt-2 rounded-xl bg-muted/50 h-20" />
                ) : adminDocsError ? (
                  <div className="mt-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-center text-sm text-destructive">
                    Could not load documents.
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-2"
                      onClick={() => refetchAdminDocs()}
                    >
                      Retry
                    </Button>
                  </div>
                ) : adminDocs.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed bg-muted/30 px-3 py-3 text-sm text-muted-foreground">
                    Not provided
                  </p>
                ) : (
                  <div className="mt-2 grid gap-2">
                    {adminDocs.map((doc) => (
                      <div
                        key={doc.kind}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/50 p-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium">
                            {formatDocumentKind(doc.kind)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDocumentType(doc.contentType)} ·{" "}
                            {formatDocumentSize(doc.size)} · Uploaded{" "}
                            {formatDocumentUploadedAt(doc.uploadedAt)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={docDownloadPending}
                            onClick={() => handleDocDownload(doc.kind)}
                          >
                            View
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={docDownloadPending}
                            onClick={() => handleDocDownload(doc.kind, "download")}
                          >
                            Download
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            <DialogFooter className="mt-4">{renderActions(detailDoctor, { showDetails: false })}</DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* Approve / suspend / reactivate confirmation */}
      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && !anyPending && setConfirmAction(null)}
      >
        {confirmAction ? (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{CONFIRM_COPY[confirmAction.kind].title}</DialogTitle>
              <DialogDescription>
                {CONFIRM_COPY[confirmAction.kind].description}{" "}
                <span className="font-medium text-foreground">{confirmAction.doctor.name}</span>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={anyPending}
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </Button>
              <Button type="button" disabled={anyPending} onClick={executeConfirm}>
                {anyPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : confirmAction.kind === "suspend" ? (
                  <ShieldOff className="size-4" aria-hidden="true" />
                ) : confirmAction.kind === "reactivate" ? (
                  <BadgeCheck className="size-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                )}
                {CONFIRM_COPY[confirmAction.kind].actionLabel}
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* Reject with reason */}
      <Dialog
        open={Boolean(rejectDoctor)}
        onOpenChange={(open) => {
          if (!open && !anyPending) {
            setRejectDoctor(null);
            resetRejectForm({ reason: "" });
          }
        }}
      >
        {rejectDoctor ? (
          <DialogContent>
            <form onSubmit={handleSubmit(onRejectSubmit)} noValidate>
              <DialogHeader>
                <DialogTitle>Reject this doctor?</DialogTitle>
                <DialogDescription>
                  The reason is recorded with the decision and shown in the
                  profile history. <span className="font-medium text-foreground">{rejectDoctor.name}</span>
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4">
                <Label htmlFor="reject-reason">Reason *</Label>
                <Textarea
                  id="reject-reason"
                  rows={4}
                  maxLength={500}
                  placeholder="Why is this application being rejected?"
                  className="mt-1.5"
                  aria-invalid={Boolean(rejectErrors.reason)}
                  disabled={anyPending}
                  {...register("reason")}
                />
                {rejectErrors.reason ? (
                  <p role="alert" className="mt-1.5 text-sm text-destructive">
                    {rejectErrors.reason.message}
                  </p>
                ) : null}
              </div>
              <DialogFooter className="mt-5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={anyPending}
                  onClick={() => setRejectDoctor(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="destructive" disabled={anyPending || rejectSubmitting}>
                  {anyPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Ban className="size-4" aria-hidden="true" />
                  )}
                  Reject doctor
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}





