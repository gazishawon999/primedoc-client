"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck,
  CreditCard,
  MapPin,
  Search,
  ShieldCheck,
  Stethoscope,
  Video,
} from "lucide-react";
import Container from "@/components/layout/Container";
import Reveal from "@/components/shared/Reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Values are backend department slugs; the catalog accepts them via the
// `department` query parameter (names are slugified server-side too).
const DEPARTMENTS = [
  { value: "", label: "Any specialty" },
  { value: "cardiology", label: "Cardiology" },
  { value: "neurology", label: "Neurology" },
  { value: "pediatrics", label: "Pediatrics" },
  { value: "dermatology", label: "Dermatology" },
  { value: "orthopedics", label: "Orthopedics" },
  { value: "general-medicine", label: "General Medicine" },
];

const PREVIEW_ROWS = [
  { icon: CalendarCheck, label: "Choose a time that suits you" },
  { icon: Video, label: "Online or in-person consultation" },
  { icon: CreditCard, label: "See the fee before you book" },
];

export default function Hero() {
  const router = useRouter();
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (department) params.set("department", department);
    if (location.trim()) params.set("location", location.trim());
    const query = params.toString();
    router.push(query ? `/doctors?${query}` : "/doctors");
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-accent/60 via-background to-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 -left-40 size-80 rounded-full bg-primary/10 blur-3xl"
      />

      <Container className="relative py-16 sm:py-24 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <Reveal>
              <Badge variant="secondary" className="gap-1.5 py-1 pr-3 pl-2">
                <Stethoscope className="size-3.5" aria-hidden="true" />
                Healthcare, made simpler
              </Badge>
              <h1 className="mt-6 text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Find the right specialist,{" "}
                <span className="text-primary">book with confidence</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                PrimeDoc brings specialist profiles, clear fees, and real-time
                availability together — so you can choose care with clarity,
                in a few simple steps.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <form
                onSubmit={handleSearch}
                className="mt-8 flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-sm sm:flex-row sm:items-end"
                aria-label="Search for a specialist"
              >
                <div className="flex-1">
                  <label
                    htmlFor="hero-department"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    Department
                  </label>
                  <select
                    id="hero-department"
                    value={department}
                    onChange={(event) => setDepartment(event.target.value)}
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
                  >
                    {DEPARTMENTS.map((option) => (
                      <option key={option.value || "any"} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label
                    htmlFor="hero-location"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    City
                  </label>
                  <div className="relative">
                    <MapPin
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="hero-location"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      placeholder="e.g. Dhaka"
                      className="h-11 pl-9"
                      autoComplete="address-level2"
                    />
                  </div>
                </div>
                <Button type="submit" size="lg" className="h-11 shrink-0">
                  <Search className="size-4" aria-hidden="true" />
                  Search doctors
                </Button>
              </form>
              <p className="mt-3 text-sm text-muted-foreground">
                Search verified specialists by department and city.
              </p>
            </Reveal>
          </div>

          <Reveal delay={0.15}>
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="rounded-3xl border bg-card p-6 shadow-lg sm:p-8" aria-label="Illustrative booking preview">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                      <Stethoscope className="size-6" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold">Specialist consultation</p>
                      <p className="text-sm text-muted-foreground">
                        In-person or online visit
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">Preview</Badge>
                </div>

                <ul className="mt-6 space-y-4">
                  {PREVIEW_ROWS.map((row) => (
                    <li key={row.label} className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                        <row.icon className="size-4.5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium">{row.label}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-center justify-between rounded-xl bg-muted/60 px-4 py-3">
                  <span className="text-sm text-muted-foreground">
                    Next steps
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    Pick a slot
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-3 flex items-center gap-2.5 rounded-2xl border bg-card px-4 py-3 shadow-md sm:-left-8">
                <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm leading-tight font-semibold">
                    Reviewed profiles
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Specialists are verified before listing
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
