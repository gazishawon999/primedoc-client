"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
} from "lucide-react";
import Container from "@/components/layout/Container";
import DoctorCard from "./DoctorCard";
import { useDepartments, useDoctors } from "@/hooks/useDoctors";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";

const SORT_OPTIONS = [
  { value: "rating_desc", label: "Top rated" },
  { value: "rating_asc", label: "Lowest rated" },
  { value: "fee_asc", label: "Fee: low to high" },
  { value: "fee_desc", label: "Fee: high to low" },
  { value: "experience_desc", label: "Most experienced" },
  { value: "experience_asc", label: "Least experienced" },
];

const SORT_VALUES = new Set(SORT_OPTIONS.map((option) => option.value));
const DEBOUNCE_MS = 400;

function parsePositiveInt(raw, fallback, max) {
  const value = Number(raw);
  if (!raw || !Number.isInteger(value) || value < 1) {
    return fallback;
  }
  return Math.min(value, max);
}

function parseUrlParams(params) {
  const sort = params.get("sort") || "rating_desc";
  return {
    // Legacy hero links send ?specialty=… — treat it as a free-text search
    // so those inbound links keep working against the backend contract.
    search: params.get("search") || params.get("specialty") || "",
    department: params.get("department") || "",
    specialization: params.get("specialization") || "",
    location: params.get("location") || "",
    minFee: params.get("minFee") || "",
    maxFee: params.get("maxFee") || "",
    sort: SORT_VALUES.has(sort) ? sort : "rating_desc",
    page: parsePositiveInt(params.get("page"), 1, 10000),
    limit: parsePositiveInt(params.get("limit"), 10, 50),
  };
}

function serializeParams(state) {
  const params = new URLSearchParams();
  if (state.search?.trim()) params.set("search", state.search.trim());
  if (state.department) params.set("department", state.department);
  if (state.specialization?.trim()) params.set("specialization", state.specialization.trim());
  if (state.location?.trim()) params.set("location", state.location.trim());
  if (state.minFee?.trim()) params.set("minFee", state.minFee.trim());
  if (state.maxFee?.trim()) params.set("maxFee", state.maxFee.trim());
  if (state.sort && state.sort !== "rating_desc") params.set("sort", state.sort);
  if (state.page && state.page !== 1) params.set("page", String(state.page));
  if (state.limit && state.limit !== 10) params.set("limit", String(state.limit));
  return params;
}

function parseFeeText(value) {
  if (!value?.trim()) return { value: undefined };
  if (!/^\d+(\.\d+)?$/.test(value.trim())) return { error: true };
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) && parsed >= 0 ? { value: parsed } : { error: true };
}

function DoctorCardSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}

export default function DoctorCatalog() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlState = useMemo(() => parseUrlParams(searchParams), [searchParams]);

  const [search, setSearch] = useState(urlState.search);
  const [specialization, setSpecialization] = useState(urlState.specialization);
  const [location, setLocation] = useState(urlState.location);
  const [minFeeText, setMinFeeText] = useState(urlState.minFee);
  const [maxFeeText, setMaxFeeText] = useState(urlState.maxFee);
  const [showFilters, setShowFilters] = useState(false);

  // Track the last URL state we applied/pushed so external navigation
  // (inbound links, back/forward) re-syncs inputs without loops.
  const lastAppliedRef = useRef(serializeParams(urlState).toString());

  useEffect(() => {
    const serialized = serializeParams(urlState).toString();
    if (serialized !== lastAppliedRef.current) {
      lastAppliedRef.current = serialized;
      setSearch(urlState.search);
      setSpecialization(urlState.specialization);
      setLocation(urlState.location);
      setMinFeeText(urlState.minFee);
      setMaxFeeText(urlState.maxFee);
    }
  }, [urlState]);

  const pushState = useCallback(
    (next) => {
      const params = serializeParams(next);
      lastAppliedRef.current = params.toString();
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  // Debounced text-filter → URL sync (resets pagination on filter change).
  // urlState is a dependency so a department/sort/pagination change within
  // the debounce window clears the pending timer and recomputes from the
  // freshest URL state instead of overwriting it with a stale closure.
  // After our own push, locals equal the URL, so the re-run timer computes
  // an identical serialization and pushes nothing (no loop).
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = {
        ...urlState,
        search,
        specialization,
        location,
        minFee: minFeeText,
        maxFee: maxFeeText,
        page: 1,
      };
      if (serializeParams(next).toString() !== serializeParams(urlState).toString()) {
        pushState(next);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, specialization, location, minFeeText, maxFeeText, urlState, pushState]);

  const minFee = parseFeeText(urlState.minFee);
  const maxFee = parseFeeText(urlState.maxFee);
  const feeError =
    minFee.error || maxFee.error
      ? "Enter fees as numbers of 0 or more."
      : minFee.value !== undefined &&
          maxFee.value !== undefined &&
          minFee.value > maxFee.value
        ? "Minimum fee cannot be greater than maximum fee."
        : null;

  const queryParams = {
    search: urlState.search || undefined,
    department: urlState.department || undefined,
    specialization: urlState.specialization || undefined,
    location: urlState.location || undefined,
    minFee: minFee.value,
    maxFee: maxFee.value,
    sort: urlState.sort,
    page: urlState.page,
    limit: urlState.limit,
  };

  const { data, isLoading, isFetching, isError, error, refetch } = useDoctors(queryParams, {
    enabled: !feeError,
  });
  const { data: departmentsData } = useDepartments();
  const departments = departmentsData?.data || [];

  const doctors = data?.data || [];
  const pagination = data?.pagination || { page: urlState.page, limit: urlState.limit, total: 0, totalPages: 0 };
  const hasActiveFilters =
    Boolean(urlState.search || urlState.department || urlState.specialization || urlState.location || urlState.minFee || urlState.maxFee) ||
    urlState.sort !== "rating_desc";

  const clearFilters = () => {
    setSearch("");
    setSpecialization("");
    setLocation("");
    setMinFeeText("");
    setMaxFeeText("");
    lastAppliedRef.current = "";
    router.replace(pathname, { scroll: false });
  };

  const goToPage = (page) => {
    pushState({ ...urlState, page });
    document.getElementById("catalog-results")?.scrollIntoView({ behavior: "smooth" });
  };

  const errorMessage =
    error?.response?.data?.message || "We could not load doctors right now. Please try again.";

  return (
    <Container className="py-10 sm:py-14">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Find a doctor
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Search verified specialists
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Browse PrimeDoc doctors by department, specialty, city, and
          consultation fee. Only verified profiles are listed.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Doctor filters">
          <div className="rounded-2xl border bg-card">
            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              aria-expanded={showFilters}
              className="flex w-full items-center justify-between px-5 py-4 font-semibold lg:hidden"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                Filters
                {hasActiveFilters ? <Badge variant="secondary">Active</Badge> : null}
              </span>
              <ChevronRight
                className={cn("size-4 transition-transform", showFilters && "rotate-90")}
                aria-hidden="true"
              />
            </button>

            <form
              onSubmit={(event) => event.preventDefault()}
              className={cn("space-y-4 px-5 pb-5 lg:block", showFilters ? "block" : "hidden")}
            >
              <div className="hidden lg:block lg:pt-5">
                <h2 className="flex items-center gap-2 font-semibold">
                  <SlidersHorizontal className="size-4" aria-hidden="true" />
                  Filters
                </h2>
              </div>

              <div>
                <Label htmlFor="doctor-search">Search</Label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="doctor-search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Doctor or specialty name"
                    maxLength={100}
                    className="h-11 pl-9"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="doctor-department">Department</Label>
                <Select
                  value={urlState.department || "all"}
                  items={[{ value: "all", label: "All departments" }, ...departments.map((department) => ({ value: department.slug, label: department.name }))]}
                  onValueChange={(value) =>
                    pushState({ ...urlState, department: value === "all" ? "" : value, page: 1 })
                  }
                >
                  <SelectTrigger id="doctor-department" className="mt-1.5 h-11 w-full">
                    <SelectValue placeholder="All departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All departments</SelectItem>
                    {departments.map((department) => (
                      <SelectItem key={department.id} value={department.slug}>
                        {department.name} ({department.doctorCount})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="doctor-specialization">Specialization</Label>
                <Input
                  id="doctor-specialization"
                  value={specialization}
                  onChange={(event) => setSpecialization(event.target.value)}
                  placeholder="Exact specialty, e.g. Cardiology"
                  maxLength={100}
                  className="mt-1.5 h-11"
                />
              </div>

              <div>
                <Label htmlFor="doctor-location">Location</Label>
                <div className="relative mt-1.5">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="doctor-location"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder="City or area"
                    maxLength={100}
                    className="h-11 pl-9"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="text-sm font-medium">Consultation fee (BDT)</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <div>
                    <span className="sr-only">Minimum fee</span>
                    <Input
                      aria-label="Minimum fee"
                      inputMode="numeric"
                      value={minFeeText}
                      onChange={(event) => setMinFeeText(event.target.value)}
                      placeholder="Min ৳"
                      className="h-11"
                    />
                  </div>
                  <div>
                    <span className="sr-only">Maximum fee</span>
                    <Input
                      aria-label="Maximum fee"
                      inputMode="numeric"
                      value={maxFeeText}
                      onChange={(event) => setMaxFeeText(event.target.value)}
                      placeholder="Max ৳"
                      className="h-11"
                    />
                  </div>
                </div>
                {feeError ? (
                  <p role="alert" className="mt-2 text-sm text-destructive">{feeError}</p>
                ) : null}
              </fieldset>

              <div>
                <Label htmlFor="doctor-sort">Sort by</Label>
                <Select
                  value={urlState.sort}
                  items={SORT_OPTIONS}
                  onValueChange={(value) => pushState({ ...urlState, sort: value, page: 1 })}
                >
                  <SelectTrigger id="doctor-sort" className="mt-1.5 h-11 w-full">
                    <SelectValue placeholder="Sort doctors" />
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

              {hasActiveFilters ? (
                <Button type="button" variant="outline" className="w-full" onClick={clearFilters}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Clear all filters
                </Button>
              ) : null}
            </form>
          </div>
        </aside>

        <section id="catalog-results" aria-label="Doctor results" className="scroll-mt-24">
          <div className="flex items-center justify-between gap-3" aria-live="polite">
            <p className="text-sm text-muted-foreground">
              {feeError ? (
                "Fix the fee filter to see results."
              ) : isLoading ? (
                "Searching doctors…"
              ) : (
                <>
                  <span className="font-semibold text-foreground">{pagination.total}</span>{" "}
                  {pagination.total === 1 ? "doctor" : "doctors"} found
                </>
              )}
            </p>
            {isFetching && !isLoading ? (
              <Badge variant="secondary">Updating…</Badge>
            ) : null}
          </div>

          {feeError ? (
            <div role="alert" className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
              <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
              <h2 className="mt-4 font-semibold">Check your fee filter</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{feeError}</p>
            </div>
          ) : isLoading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <DoctorCardSkeleton key={index} />
              ))}
            </div>
          ) : isError ? (
            <div role="alert" className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
              <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
              <h2 className="mt-4 font-semibold">Could not load doctors</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{errorMessage}</p>
              <Button variant="outline" className="mt-5" onClick={() => refetch()}>
                <RotateCcw className="size-4" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : doctors.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <SearchX className="size-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-semibold">No doctors match your filters</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {hasActiveFilters
                  ? "Try broadening your search — a different department, city, or fee range may show more specialists."
                  : "Verified doctor profiles are being added. Check back soon or browse by department above."}
              </p>
              {hasActiveFilters ? (
                <Button variant="outline" className="mt-5" onClick={clearFilters}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {doctors.map((doctor) => (
                  <DoctorCard key={doctor.id} doctor={doctor} />
                ))}
              </div>

              {pagination.totalPages > 1 ? (
                <nav aria-label="Doctor results pages" className="mt-10 flex items-center justify-center gap-3">
                  <Button
                    variant="outline"
                    disabled={pagination.page <= 1}
                    onClick={() => goToPage(pagination.page - 1)}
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
                    onClick={() => goToPage(pagination.page + 1)}
                  >
                    Next
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Button>
                </nav>
              ) : null}
            </>
          )}
        </section>
      </div>
    </Container>
  );
}
