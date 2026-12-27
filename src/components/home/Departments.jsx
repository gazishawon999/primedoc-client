"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Baby,
  Bone,
  Brain,
  HeartPulse,
  RotateCcw,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import Container from "@/components/layout/Container";
import SectionHeading from "@/components/shared/SectionHeading";
import Reveal from "@/components/shared/Reveal";
import { useDepartments } from "@/hooks/useDoctors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// Local icon mapping by backend department slug; unknown slugs fall back
// to a generic medical icon so new departments still render correctly.
const DEPARTMENT_ICONS = {
  cardiology: HeartPulse,
  neurology: Brain,
  pediatrics: Baby,
  dermatology: Sparkles,
  orthopedics: Bone,
  "general-medicine": Stethoscope,
};

function DepartmentSkeleton() {
  return (
    <div className="flex items-start gap-4 rounded-2xl border bg-card p-6" aria-hidden="true">
      <Skeleton className="size-12 shrink-0 rounded-2xl" />
      <div className="flex-1 space-y-2.5">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    </div>
  );
}

export default function Departments() {
  const { data, isLoading, isError, error, refetch } = useDepartments();
  const departments = data?.data || [];

  return (
    <section id="departments" className="scroll-mt-20 bg-muted/40 py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Departments"
          title="Browse by department"
          description="Start with the kind of care you need. Doctor counts update live as specialists are verified."
        />

        {isLoading ? (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            <span className="sr-only">Loading departments…</span>
            {Array.from({ length: 6 }).map((_, index) => (
              <DepartmentSkeleton key={index} />
            ))}
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="mx-auto mt-12 max-w-xl rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
          >
            <AlertTriangle className="mx-auto size-8 text-destructive" aria-hidden="true" />
            <h3 className="mt-4 font-semibold">Could not load departments</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {error?.response?.data?.message ||
                "We could not load departments right now. Please try again."}
            </p>
            <Button variant="outline" className="mt-5" onClick={() => refetch()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : departments.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-dashed bg-card p-8 text-center">
            <h3 className="font-semibold">Departments are being added</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              PrimeDoc departments will appear here as they are set up.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((department, index) => {
              const Icon = DEPARTMENT_ICONS[department.slug] || Stethoscope;
              return (
                <Reveal key={department.id} delay={index * 0.06}>
                  <Link
                    href={`/doctors?department=${department.slug}`}
                    className="group flex h-full items-start gap-4 rounded-2xl border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-lg font-semibold">
                        {department.name}
                      </span>
                      {department.description ? (
                        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                          {department.description}
                        </span>
                      ) : null}
                      <span className="mt-1 block text-sm font-medium text-primary">
                        {department.doctorCount > 0
                          ? `${department.doctorCount} verified ${department.doctorCount === 1 ? "doctor" : "doctors"}`
                          : "No verified doctors yet"}
                      </span>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                        Browse specialists
                        <ArrowRight
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}
