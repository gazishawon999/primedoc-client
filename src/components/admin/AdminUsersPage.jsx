"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  TriangleAlert,
  UserCog,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import Reveal from "@/components/shared/Reveal";
import { authClient } from "@/lib/auth-client";
import {
  useAdminUsers,
  useReactivateUser,
  useSuspendUser,
  useUpdateUserRole,
} from "@/hooks/useAdmin";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Textarea } from "@/components/ui/textarea";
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

const ROLE_FILTER_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "patient", label: "Patient" },
  { value: "operator", label: "Operator" },
  { value: "admin", label: "Admin" },
];

const ROLE_OPTIONS = [
  { value: "patient", label: "Patient" },
  { value: "operator", label: "Operator" },
  { value: "admin", label: "Admin" },
];

const ACCOUNT_STATUS_OPTIONS = [
  { value: "all", label: "All accounts" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

// Mirrors the backend suspension-reason validator: required, trimmed
// length 1-500.
const suspendSchema = z.object({
  reason: z
    .string()
    .refine((value) => value.trim().length >= 1, "A reason is required")
    .refine((value) => value.trim().length <= 500, "Reason must be 500 characters or fewer"),
});

const SORT_OPTIONS = [
  { value: "createdAt_desc", label: "Newest first" },
  { value: "createdAt_asc", label: "Oldest first" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
];

const ROLE_STYLES = {
  patient: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
  operator: "bg-accent text-primary",
  admin: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200",
};

function RoleBadge({ role }) {
  return (
    <Badge variant="outline" className={cn("capitalize", ROLE_STYLES[role])}>
      {role}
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

function roleChangeConsequences(target, proposedRole) {
  const notes = ["This takes effect immediately on their next request — no re-login is needed."];
  if (target.role === "operator" && proposedRole !== "operator") {
    notes.push(
      "They will lose operator dashboard and API access. Any existing doctor profile and appointments remain unchanged — a verified public profile stays listed until it is suspended from Doctor Management.",
    );
  }
  if (proposedRole === "admin" && target.role !== "admin") {
    notes.push(
      "They will gain full admin access, including doctor verification and user management.",
    );
  }
  if (target.role === "admin" && proposedRole !== "admin") {
    notes.push(
      "Demoting an admin is blocked by the server if this is the last active admin account.",
    );
  }
  return notes;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;

  const [roleFilter, setRoleFilter] = useState(() => searchParams.get("role") || "");
  const [accountStatus, setAccountStatus] = useState(() => {
    const suspended = searchParams.get("suspended");
    if (suspended === "true") return "suspended";
    if (suspended === "false") return "active";
    return "all";
  });
  const [sort, setSort] = useState(() => searchParams.get("sort") || "createdAt_desc");
  const [page, setPage] = useState(() => {
    const parsed = Number.parseInt(searchParams.get("page") || "1", 10);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
  });
  const [searchInput, setSearchInput] = useState(() => searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get("search") || "",
  );

  const [roleTarget, setRoleTarget] = useState(null);
  const [proposedRole, setProposedRole] = useState("patient");
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [reactivateTarget, setReactivateTarget] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const lastWrittenRef = useRef(searchParams.toString());
  useEffect(() => {
    const params = new URLSearchParams();
    if (roleFilter) params.set("role", roleFilter);
    if (accountStatus === "suspended") params.set("suspended", "true");
    if (accountStatus === "active") params.set("suspended", "false");
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (sort !== "createdAt_desc") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    if (query !== lastWrittenRef.current) {
      lastWrittenRef.current = query;
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }, [roleFilter, accountStatus, sort, page, debouncedSearch, pathname, router]);

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminUsers({
    role: roleFilter || undefined,
    suspended:
      accountStatus === "suspended"
        ? true
        : accountStatus === "active"
          ? false
          : undefined,
    search: debouncedSearch || undefined,
    sort,
    page,
    limit: 10,
  });

  const updateRole = useUpdateUserRole();
  const suspendUser = useSuspendUser();
  const reactivateUser = useReactivateUser();

  const {
    register,
    handleSubmit,
    reset: resetSuspendForm,
    formState: { errors: suspendErrors, isSubmitting: suspendSubmitting },
  } = useForm({
    resolver: zodResolver(suspendSchema),
    defaultValues: { reason: "" },
  });

  const users = data?.data || [];
  const pagination = data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const hasFilters = Boolean(
    roleFilter || accountStatus !== "all" || debouncedSearch || sort !== "createdAt_desc",
  );
  const anySuspensionPending = suspendUser.isPending || reactivateUser.isPending;

  const clearFilters = () => {
    setRoleFilter("");
    setAccountStatus("all");
    setSort("createdAt_desc");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  const applyFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const openRoleDialog = (user) => {
    setRoleTarget(user);
    setProposedRole(user.role);
  };

  const handleRoleSubmit = async () => {
    if (!roleTarget) return;
    try {
      await updateRole.mutateAsync({ userId: roleTarget.id, role: proposedRole });
      toast.success(`Role updated to ${proposedRole}`);
      setRoleTarget(null);
    } catch (roleError) {
      const httpStatus = roleError?.response?.status;
      const message =
        httpStatus === 409
          ? roleError?.response?.data?.message ||
            "This role can no longer be changed. Refreshing the latest list…"
          : roleError?.response?.data?.message || "Could not update this role. Please try again.";
      toast.error(message);
      if (httpStatus === 409) {
        setRoleTarget(null);
      }
    }
  };

  const isPendingForTarget =
    updateRole.isPending && roleTarget
      ? String(updateRole.variables?.userId) === String(roleTarget.id)
      : false;

  const handleSuspensionError = (suspensionError, fallback) => {
    const httpStatus = suspensionError?.response?.status;
    const message =
      httpStatus === 409
        ? suspensionError?.response?.data?.message ||
          "This account's suspension status has changed. Refreshing the latest list…"
        : suspensionError?.response?.data?.message || fallback;
    toast.error(message);
    if (httpStatus === 409) {
      setSuspendTarget(null);
      setReactivateTarget(null);
      resetSuspendForm({ reason: "" });
    }
  };

  const onSuspendSubmit = async (values) => {
    if (!suspendTarget) return;
    try {
      await suspendUser.mutateAsync({
        userId: suspendTarget.id,
        reason: values.reason.trim(),
      });
      toast.success("User suspended");
      setSuspendTarget(null);
      resetSuspendForm({ reason: "" });
    } catch (suspendError) {
      handleSuspensionError(suspendError, "Could not suspend this user. Please try again.");
    }
  };

  const handleReactivate = async () => {
    if (!reactivateTarget) return;
    try {
      await reactivateUser.mutateAsync({ userId: reactivateTarget.id });
      toast.success("User reactivated");
      setReactivateTarget(null);
    } catch (reactivateError) {
      handleSuspensionError(
        reactivateError,
        "Could not reactivate this user. Please try again.",
      );
    }
  };

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Admin dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">User management</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Search platform accounts and manage their roles. Role changes take
          effect immediately and never delete profiles or appointments.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <Label htmlFor="admin-user-search">Search</Label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="admin-user-search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search name or email…"
                className="h-11 pl-9"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="admin-user-role">Role</Label>
            <Select
              value={roleFilter || "all"}
              items={ROLE_FILTER_OPTIONS}
              onValueChange={(value) => applyFilter(setRoleFilter)(value === "all" ? "" : value)}
            >
              <SelectTrigger id="admin-user-role" className="mt-1.5 h-11 w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="admin-user-account-status">Account status</Label>
            <Select
              value={accountStatus}
              items={ACCOUNT_STATUS_OPTIONS}
              onValueChange={applyFilter(setAccountStatus)}
            >
              <SelectTrigger id="admin-user-account-status" className="mt-1.5 h-11 w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACCOUNT_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="admin-user-sort">Sort</Label>
            <Select value={sort} items={SORT_OPTIONS} onValueChange={applyFilter(setSort)}>
              <SelectTrigger id="admin-user-sort" className="mt-1.5 h-11 w-44">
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
          ? "Loading users…"
          : `${pagination.total} ${pagination.total === 1 ? "user" : "users"} found`}
        {isFetching && !isLoading ? " · Updating…" : ""}
      </p>

      {isError ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <TriangleAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load users</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message || "We could not load the users right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          <span className="sr-only">Loading users…</span>
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
          <h2 className="font-semibold">
            {hasFilters ? "No users match these filters" : "No users yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {hasFilters
              ? "Try a different role or search term."
              : "Registered accounts will appear here."}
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
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Account status</TableHead>
                  <TableHead>Email verified</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const isOwnRow = currentUserId !== null && String(user.id) === currentUserId;
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="size-10 shrink-0">
                            {user.image ? <AvatarImage src={user.image} alt="" /> : null}
                            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {user.name || "Unnamed user"}
                              {isOwnRow ? (
                                <span className="ml-2 text-xs font-normal text-muted-foreground">(You)</span>
                              ) : null}
                            </p>
                            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                            {user.suspended ? (
                              <p className="truncate text-xs text-rose-600 dark:text-rose-400">
                                Suspended {formatDateTime(user.suspendedAt)}
                                {user.suspensionReason ? ` — “${user.suspensionReason}”` : ""}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={user.role} />
                      </TableCell>
                      <TableCell>
                        {user.suspended ? (
                          <Badge
                            variant="outline"
                            className="bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200"
                          >
                            Suspended
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                          >
                            Active
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.emailVerified ? (
                          <span className="inline-flex items-center gap-1.5 text-sm">
                            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                            <XCircle className="size-4" aria-hidden="true" />
                            Not verified
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{formatDateTime(user.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        {isOwnRow ? (
                          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
                            You cannot change your own role or suspension
                          </p>
                        ) : (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={updateRole.isPending || anySuspensionPending}
                              onClick={() => openRoleDialog(user)}
                              aria-label={`Change role for ${user.name || user.email}`}
                            >
                              <UserCog className="size-4" aria-hidden="true" />
                              <span className="hidden sm:inline">Change role</span>
                            </Button>
                            {user.suspended ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={anySuspensionPending || updateRole.isPending}
                                onClick={() => setReactivateTarget(user)}
                                aria-label={`Reactivate ${user.name || user.email}`}
                              >
                                <ShieldCheck className="size-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Reactivate</span>
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={anySuspensionPending || updateRole.isPending}
                                onClick={() => setSuspendTarget(user)}
                                aria-label={`Suspend ${user.name || user.email}`}
                              >
                                <ShieldOff className="size-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Suspend</span>
                              </Button>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {pagination.totalPages > 1 ? (
            <nav aria-label="User list pages" className="mt-8 flex items-center justify-center gap-3">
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

      {/* Role change confirmation */}
      <Dialog
        open={Boolean(roleTarget)}
        onOpenChange={(open) => !open && !updateRole.isPending && setRoleTarget(null)}
      >
        {roleTarget ? (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change role</DialogTitle>
              <DialogDescription>
                Update the platform role for{" "}
                <span className="font-medium text-foreground">
                  {roleTarget.name} ({roleTarget.email})
                </span>
                .
              </DialogDescription>
            </DialogHeader>

            <div className="mt-2 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Current role</span>
                <RoleBadge role={roleTarget.role} />
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                <span className="text-muted-foreground">New role</span>
                <RoleBadge role={proposedRole} />
              </div>

              <div>
                <Label htmlFor="admin-user-new-role">New role</Label>
                <Select value={proposedRole} items={ROLE_OPTIONS} onValueChange={setProposedRole} disabled={updateRole.isPending}>
                  <SelectTrigger id="admin-user-new-role" className="mt-1.5 h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <ul className="space-y-1.5">
                {roleChangeConsequences(roleTarget, proposedRole).map((note) => (
                  <li key={note} className="flex gap-2 text-sm text-muted-foreground">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={updateRole.isPending}
                onClick={() => setRoleTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={updateRole.isPending || proposedRole === roleTarget.role}
                onClick={handleRoleSubmit}
              >
                {isPendingForTarget ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UserCog className="size-4" aria-hidden="true" />
                )}
                Update role
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* Suspend with reason */}
      <Dialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => {
          if (!open && !suspendUser.isPending) {
            setSuspendTarget(null);
            resetSuspendForm({ reason: "" });
          }
        }}
      >
        {suspendTarget ? (
          <DialogContent>
            <form onSubmit={handleSubmit(onSuspendSubmit)} noValidate>
              <DialogHeader>
                <DialogTitle>Suspend this account?</DialogTitle>
                <DialogDescription>
                  Suspending{" "}
                  <span className="font-medium text-foreground">
                    {suspendTarget.name} ({suspendTarget.email})
                  </span>{" "}
                  blocks sign-in and protected API access immediately,
                  including for already-issued sessions. Doctor profiles,
                  appointments, and payment records are not deleted or
                  cancelled — profile visibility is managed separately in
                  Doctor Management.
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4">
                <Label htmlFor="suspend-reason">Reason *</Label>
                <Textarea
                  id="suspend-reason"
                  rows={4}
                  maxLength={500}
                  placeholder="Why is this account being suspended?"
                  className="mt-1.5"
                  aria-invalid={Boolean(suspendErrors.reason)}
                  disabled={suspendUser.isPending}
                  {...register("reason")}
                />
                {suspendErrors.reason ? (
                  <p role="alert" className="mt-1.5 text-sm text-destructive">
                    {suspendErrors.reason.message}
                  </p>
                ) : null}
              </div>
              <DialogFooter className="mt-5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={suspendUser.isPending}
                  onClick={() => setSuspendTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={suspendUser.isPending || suspendSubmitting}
                >
                  {suspendUser.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldOff className="size-4" aria-hidden="true" />
                  )}
                  Suspend account
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* Reactivate confirmation */}
      <Dialog
        open={Boolean(reactivateTarget)}
        onOpenChange={(open) => !open && !reactivateUser.isPending && setReactivateTarget(null)}
      >
        {reactivateTarget ? (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reactivate this account?</DialogTitle>
              <DialogDescription>
                Reactivating{" "}
                <span className="font-medium text-foreground">
                  {reactivateTarget.name} ({reactivateTarget.email})
                </span>{" "}
                restores sign-in and protected API access. It does not change
                any doctor verification status — profile visibility is managed
                separately in Doctor Management.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={reactivateUser.isPending}
                onClick={() => setReactivateTarget(null)}
              >
                Cancel
              </Button>
              <Button type="button" disabled={reactivateUser.isPending} onClick={handleReactivate}>
                {reactivateUser.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="size-4" aria-hidden="true" />
                )}
                Reactivate account
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
