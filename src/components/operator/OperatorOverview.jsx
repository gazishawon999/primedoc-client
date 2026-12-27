"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  Clock,
  FilePlus2,
  GraduationCap,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Star,
  User,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import DoctorProfileForm from "./DoctorProfileForm";
import Reveal from "@/components/shared/Reveal";
import { useOwnDoctorProfile } from "@/hooks/useOperatorProfile";
import {
  formatBDTFee,
  formatDepartmentName,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const STATUS_UI = {
  pending: {
    icon: Clock,
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    label: "Pending verification",
    text: "Your profile is with our admin team for review. It stays hidden from doctor search until it is approved — usually this only takes a short while.",
  },
  verified: {
    icon: BadgeCheck,
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
    label: "Verified",
    text: "Your profile is approved and visible in doctor search. Slot management arrives in the next phase.",
  },
  rejected: {
    icon: ShieldAlert,
    badgeClass: "bg-destructive/10 text-destructive",
    label: "Not approved",
    text: "Your profile was not approved. Please contact PrimeDoc support for guidance before creating a new application.",
  },
  suspended: {
    icon: ShieldAlert,
    badgeClass: "bg-muted text-muted-foreground",
    label: "Suspended",
    text: "Your listing is currently suspended. Please contact PrimeDoc support for details.",
  },
};

const NEXT_FEATURES = [
  {
    icon: CalendarClock,
    title: "Schedule & slots",
    description:
      "Create consultation slots with your fee and visit type, and manage availability day by day. Arrives in the next operator phase.",
  },
  {
    icon: Users,
    title: "Patient queue",
    description:
      "See upcoming patients once appointment tools for doctors launch in a later phase.",
  },
  {
    icon: BarChart3,
    title: "Analytics & earnings",
    description:
      "Track appointment volume and revenue generated through PrimeDoc in a later phase.",
  },
];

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

function OverviewSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <span className="sr-only">Loading your doctor profile…</span>
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="h-52 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-36 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export default function OperatorOverview() {
  const [showForm, setShowForm] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const { data, isLoading, isError, error, refetch } = useOwnDoctorProfile();

  const statusCode = error?.response?.status;
  const hasNoProfile = isError && statusCode === 404;
  const doctor = data?.data;
  const status = STATUS_UI[doctor?.verificationStatus] || STATUS_UI.pending;
  const StatusIcon = status.icon;

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Doctor / Operator dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Your practice, in one place</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Manage your PrimeDoc doctor profile and verification status. Patient
          tools arrive in later phases.
        </p>
      </Reveal>

      {isLoading ? (
        <div className="mt-8">
          <OverviewSkeleton />
        </div>
      ) : isError && !hasNoProfile ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">
            {statusCode === 403 ? "Doctor account required" : "Could not load your profile"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message ||
              "We could not load your doctor profile right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : hasNoProfile || !doctor ? (
        <>
          <Reveal delay={0.05}>
            <div className="mt-8 rounded-3xl border border-dashed bg-muted/40 px-6 py-10 text-center sm:px-10">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <FilePlus2 className="size-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl font-semibold">No doctor profile yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Create your PrimeDoc doctor profile to be reviewed for listing
                in doctor search. It will stay hidden until an admin approves
                it.
              </p>
              {!showForm ? (
                <Button size="lg" className="mt-6" onClick={() => setShowForm(true)}>
                  Create doctor profile
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </Reveal>

          {showForm ? (
            <section
              id="create-doctor-profile"
              aria-labelledby="create-profile-heading"
              className="mt-8 scroll-mt-24 rounded-3xl border bg-card p-6 sm:p-8"
            >
              <h2 id="create-profile-heading" className="text-xl font-semibold">
                Create your doctor profile
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                These details are reviewed before your profile can appear in
                search. Fields marked * are required.
              </p>
              <div className="mt-6">
                <DoctorProfileForm
                  onCreated={() => setShowForm(false)}
                  onDuplicate={() => refetch()}
                />
              </div>
            </section>
          ) : null}
        </>
      ) : (
        <>
          <Reveal delay={0.05}>
            <div className="mt-8 rounded-3xl border bg-card p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-4">
                  {doctor.image && !imageFailed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={doctor.image}
                      alt=""
                      onError={() => setImageFailed(true)}
                      className="size-16 shrink-0 rounded-full bg-accent object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent text-xl font-bold text-primary"
                    >
                      {getInitials(doctor.name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate text-2xl font-bold tracking-tight">
                      {doctor.name}
                    </h2>
                    <p className="mt-0.5 text-muted-foreground">{doctor.specialization}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="secondary">{formatDepartmentName(doctor.department)}</Badge>
                      {(doctor.availability?.modes || []).map((mode) => (
                        <Badge key={mode} variant="outline" className="gap-1.5 capitalize">
                          {mode === "online" ? (
                            <Video className="size-3.5" aria-hidden="true" />
                          ) : (
                            <User className="size-3.5" aria-hidden="true" />
                          )}
                          {mode === "online" ? "Online" : "In-person"}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <Badge variant="outline" className={cn("gap-1.5", status.badgeClass)}>
                  <StatusIcon className="size-3.5" aria-hidden="true" />
                  {status.label}
                </Badge>
              </div>

              <p className="mt-5 rounded-2xl bg-muted/60 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                {status.text}
              </p>

              <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-2">
                  <Star className="size-4 shrink-0 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {doctor.ratingCount > 0 ? (
                    <span>
                      <span className="font-semibold">{doctor.averageRating.toFixed(1)}</span>{" "}
                      <span className="text-muted-foreground">({doctor.ratingCount} reviews)</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">No ratings yet</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Briefcase className="size-4 shrink-0" aria-hidden="true" />
                  {doctor.experienceYears} {doctor.experienceYears === 1 ? "year" : "years"} experience
                </div>
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <Wallet className="size-4 shrink-0" aria-hidden="true" />
                  {formatBDTFee(doctor.consultationFee)} / visit
                </div>
                {doctor.location ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{doctor.location}</span>
                  </div>
                ) : null}
                {doctor.clinicName ? (
                  <div className="flex items-center gap-2 text-muted-foreground sm:col-span-2">
                    <Building2 className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{doctor.clinicName}</span>
                  </div>
                ) : null}
              </dl>

              {doctor.qualifications?.length ? (
                <div className="mt-6">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <GraduationCap className="size-5 text-primary" aria-hidden="true" />
                    Qualifications
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {doctor.qualifications.map((qualification, index) => (
                      <li
                        key={`${qualification.degree}-${qualification.institution}-${index}`}
                        className="rounded-xl bg-muted/50 px-4 py-2.5 text-sm"
                      >
                        <span className="font-medium">{qualification.degree}</span>
                        {qualification.institution ? (
                          <span className="text-muted-foreground"> — {qualification.institution}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {doctor.bio ? (
                <p className="mt-6 leading-relaxed whitespace-pre-line text-muted-foreground">
                  {doctor.bio}
                </p>
              ) : null}

              {doctor.availability?.note ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Availability: </span>
                  {doctor.availability.note}
                </p>
              ) : null}

              {doctor.verificationStatus === "verified" ? (
                <Link
                  href={`/doctors/${doctor.id}`}
                  className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
                >
                  View public profile
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </Reveal>
        </>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {NEXT_FEATURES.map((feature, index) => (
          <Reveal key={feature.title} delay={index * 0.08}>
            <div className="flex h-full flex-col rounded-2xl border bg-card p-5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
                <feature.icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-semibold">{feature.title}</h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
              <p className="mt-4 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Coming in a later phase
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
