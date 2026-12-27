"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  GraduationCap,
  MapPin,
  RotateCcw,
  SearchX,
  Star,
  TriangleAlert,
  User,
  Video,
  Wallet,
} from "lucide-react";
import Container from "@/components/layout/Container";
import DoctorSlots from "./DoctorSlots";
import BookingDialog from "./BookingDialog";
import { useDoctor } from "@/hooks/useDoctors";
import { authClient } from "@/lib/auth-client";
import {
  formatBDTFee,
  formatDepartmentName,
  formatSlotDate,
  formatSlotTime,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const DOCTOR_ID_RE = /^[a-f\d]{24}$/i;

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

function BackLink() {
  return (
    <Link
      href="/doctors"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to doctors
    </Link>
  );
}

function DetailSkeleton() {
  return (
    <Container className="py-10 sm:py-14">
      <div aria-busy="true" className="space-y-8">
        <span className="sr-only">Loading doctor profile…</span>
        <Skeleton className="h-5 w-40" />
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <Skeleton className="h-48 rounded-3xl" />
            <Skeleton className="h-40 rounded-3xl" />
            <Skeleton className="h-56 rounded-3xl" />
          </div>
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      </div>
    </Container>
  );
}

function NotFoundState() {
  return (
    <Container className="py-16 sm:py-24">
      <div className="mx-auto max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
          <SearchX className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-3xl font-bold tracking-tight">Doctor not found</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          This profile may not exist, or the doctor is not currently verified
          and listed on PrimeDoc.
        </p>
        <Link href="/doctors" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Browse doctors
        </Link>
      </div>
    </Container>
  );
}

export default function DoctorDetail({ doctorId }) {
  const router = useRouter();
  const [imageFailed, setImageFailed] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const currentUser = session?.user;
  const isValidId = DOCTOR_ID_RE.test(doctorId || "");
  const { data, isLoading, isError, error, refetch } = useDoctor(doctorId, {
    enabled: isValidId,
  });

  if (!isValidId) {
    return <NotFoundState />;
  }

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (isError) {
    const status = error?.response?.status;
    if (status === 400 || status === 404) {
      return <NotFoundState />;
    }
    return (
      <Container className="py-16 sm:py-24">
        <div role="alert" className="mx-auto max-w-md text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <TriangleAlert className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-2xl font-bold tracking-tight">
            Could not load this doctor
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            {error?.response?.data?.message ||
              "We could not load this profile right now. Please try again."}
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button onClick={() => refetch()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Retry
            </Button>
            <Link href="/doctors" className={cn(buttonVariants({ variant: "outline" }))}>
              Back to doctors
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  const doctor = data?.data;
  if (!doctor) {
    return <NotFoundState />;
  }

  const modes = doctor.availability?.modes || [];
  const showImage = doctor.image && !imageFailed;

  const handleBookRequest = (slot) => {
    if (isSessionPending) {
      return;
    }
    if (!currentUser) {
      toast.info("Please sign in as a patient to book this slot.");
      router.push(`/login?callbackUrl=${encodeURIComponent(`/doctors/${doctor.id}`)}`);
      return;
    }
    if (currentUser.role !== "patient") {
      toast.error("Only patient accounts can book appointments.");
      return;
    }
    setSelectedSlot(slot);
    setBookingOpen(true);
  };

  const handleSidebarBook = () => {
    if (!selectedSlot) {
      document
        .getElementById("available-slots")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    handleBookRequest(selectedSlot);
  };

  const handleBooked = () => {
    setBookingOpen(false);
    setSelectedSlot(null);
    router.push("/dashboard/patient");
    router.refresh();
  };

  const handleBookingConflict = () => {
    setBookingOpen(false);
    setSelectedSlot(null);
  };

  return (
    <Container className="py-8 sm:py-12">
      <BackLink />

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Card>
            <CardContent className="py-6 sm:py-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                {showImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={doctor.image}
                    alt=""
                    onError={() => setImageFailed(true)}
                    className="size-20 shrink-0 rounded-full bg-accent object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-20 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-bold text-primary"
                  >
                    {getInitials(doctor.name)}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
                    {doctor.name}
                    {doctor.isVerified ? (
                      <BadgeCheck className="size-6 shrink-0 text-primary" aria-label="Verified doctor" />
                    ) : null}
                  </h1>
                  <p className="mt-1 text-base text-muted-foreground">
                    {doctor.specialization}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{formatDepartmentName(doctor.department)}</Badge>
                    {modes.map((mode) => (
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

                  <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <Star className="size-4 shrink-0 fill-amber-400 text-amber-400" aria-hidden="true" />
                      {doctor.ratingCount > 0 ? (
                        <span>
                          <span className="font-semibold">{doctor.averageRating.toFixed(1)}</span>{" "}
                          <span className="text-muted-foreground">
                            ({doctor.ratingCount} {doctor.ratingCount === 1 ? "review" : "reviews"})
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">No ratings yet</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Briefcase className="size-4 shrink-0" aria-hidden="true" />
                      {doctor.experienceYears} {doctor.experienceYears === 1 ? "year" : "years"} experience
                    </div>
                    {doctor.location ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="size-4 shrink-0" aria-hidden="true" />
                        {doctor.location}
                      </div>
                    ) : null}
                    {doctor.clinicName ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Building2 className="size-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{doctor.clinicName}</span>
                      </div>
                    ) : null}
                  </dl>
                </div>
              </div>
            </CardContent>
          </Card>

          {doctor.bio ? (
            <section aria-labelledby="doctor-bio-heading" className="mt-8">
              <h2 id="doctor-bio-heading" className="text-xl font-semibold">About</h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-muted-foreground">
                {doctor.bio}
              </p>
            </section>
          ) : null}

          <section aria-labelledby="doctor-qualifications-heading" className="mt-8">
            <h2 id="doctor-qualifications-heading" className="flex items-center gap-2 text-xl font-semibold">
              <GraduationCap className="size-5 text-primary" aria-hidden="true" />
              Qualifications
            </h2>
            {doctor.qualifications?.length ? (
              <ul className="mt-4 space-y-2.5">
                {doctor.qualifications.map((qualification, index) => (
                  <li
                    key={`${qualification.degree}-${qualification.institution}-${index}`}
                    className="rounded-xl border bg-card px-4 py-3 text-sm"
                  >
                    <span className="font-medium">{qualification.degree}</span>
                    {qualification.institution ? (
                      <span className="text-muted-foreground"> — {qualification.institution}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Qualifications have not been listed for this doctor yet.
              </p>
            )}
          </section>

          <DoctorSlots
            doctorId={doctor.id}
            selectedSlotId={selectedSlot?.id}
            onBookRequest={handleBookRequest}
          />
        </div>

        <aside className="rounded-3xl border bg-card p-6 lg:sticky lg:top-24" aria-label="Booking summary">
          <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Wallet className="size-4" aria-hidden="true" />
            Consultation fee
          </p>
          <p className="mt-2 text-3xl font-bold text-primary">
            {formatBDTFee(doctor.consultationFee)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">per visit</p>

          {doctor.availability?.note ? (
            <p className="mt-4 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              {doctor.availability.note}
            </p>
          ) : null}

          <Button
            size="lg"
            className="mt-5 w-full"
            disabled={isSessionPending}
            onClick={handleSidebarBook}
          >
            {selectedSlot
              ? currentUser?.role === "patient"
                ? "Book this slot"
                : currentUser
                  ? "Patients only"
                  : "Sign in to book"
              : "Choose a slot to book"}
          </Button>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
            {selectedSlot
              ? `${formatSlotDate(selectedSlot.date)} · ${formatSlotTime(selectedSlot.startTime)} – ${formatSlotTime(selectedSlot.endTime)}`
              : "Pick a time from Available slots to continue. Payment comes after booking."}
          </p>

          <Link
            href="/doctors"
            className={cn(buttonVariants({ variant: "outline" }), "mt-5 w-full")}
          >
            Back to doctors
          </Link>
        </aside>
      </div>

      {selectedSlot ? (
        <BookingDialog
          key={selectedSlot.id}
          doctor={doctor}
          slot={selectedSlot}
          open={bookingOpen}
          onOpenChange={setBookingOpen}
          onBooked={handleBooked}
          onConflict={handleBookingConflict}
        />
      ) : null}
    </Container>
  );
}
