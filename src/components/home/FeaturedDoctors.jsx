"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, RotateCcw, Stethoscope } from "lucide-react";
import Container from "@/components/layout/Container";
import SectionHeading from "@/components/shared/SectionHeading";
import Reveal from "@/components/shared/Reveal";
import DoctorCard from "@/components/doctors/DoctorCard";
import { useDoctors } from "@/hooks/useDoctors";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function FeaturedSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5" aria-hidden="true">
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

export default function FeaturedDoctors() {
  const { data, isLoading, isError, error, refetch } = useDoctors({
    sort: "rating_desc",
    limit: 4,
    page: 1,
  });

  const doctors = data?.data || [];

  return (
    <section className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Featured specialists"
          title="Specialists patients can trust"
          description="The highest-rated verified doctors on PrimeDoc, updated from live specialist profiles."
        />

        {isLoading ? (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
            <span className="sr-only">Loading featured doctors…</span>
            {Array.from({ length: 4 }).map((_, index) => (
              <FeaturedSkeleton key={index} />
            ))}
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="mx-auto mt-12 max-w-xl rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
          >
            <AlertTriangle className="mx-auto size-8 text-destructive" aria-hidden="true" />
            <h3 className="mt-4 font-semibold">Could not load featured doctors</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {error?.response?.data?.message ||
                "We could not load featured doctors right now. Please try again."}
            </p>
            <Button variant="outline" className="mt-5" onClick={() => refetch()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : doctors.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-dashed bg-card p-8 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <Stethoscope className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-semibold">Featured doctors are coming soon</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Verified specialist profiles will be featured here once doctors
              complete verification on PrimeDoc.
            </p>
            <Link href="/doctors" className={cn(buttonVariants({ variant: "outline" }), "mt-5")}>
              Browse doctors
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {doctors.map((doctor, index) => (
                <Reveal key={doctor.id} delay={index * 0.08}>
                  <DoctorCard doctor={doctor} />
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.1} className="mt-10 text-center">
              <Link
                href="/doctors"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
              >
                Browse all doctors
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Reveal>
          </>
        )}
      </Container>
    </section>
  );
}
