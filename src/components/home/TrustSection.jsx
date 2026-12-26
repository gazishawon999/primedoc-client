import {
  CreditCard,
  FileText,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import Container from "@/components/layout/Container";
import SectionHeading from "@/components/shared/SectionHeading";
import Reveal from "@/components/shared/Reveal";

// Trust points without invented statistics: live platform metrics will
// populate this section from PrimeDoc data in a later phase.
const TRUST_POINTS = [
  {
    icon: ShieldCheck,
    title: "Reviewed specialist profiles",
    description:
      "Doctors complete a profile and verification review before they appear in the public directory.",
  },
  {
    icon: LockKeyhole,
    title: "Secure payments",
    description:
      "Checkout is handled through SSLCommerz with server-side verification before any booking is confirmed.",
  },
  {
    icon: CreditCard,
    title: "Clear fees up front",
    description:
      "See the consultation fee and visit type before you pay — no surprises after booking.",
  },
  {
    icon: FileText,
    title: "Organized visit history",
    description:
      "Appointments, payment receipts, and consultation notes stay together in your PrimeDoc account.",
  },
];

export default function TrustSection() {
  return (
    <section className="bg-muted/40 py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Why PrimeDoc"
          title="Designed around patient trust"
          description="Transparent pricing, verified professionals, and secure payments — the foundations of care you can book with confidence."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_POINTS.map((point, index) => (
            <Reveal key={point.title} delay={index * 0.08}>
              <div className="h-full rounded-2xl border bg-card p-6 text-center transition-shadow hover:shadow-md sm:text-left">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                  <point.icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-base font-semibold">
                  {point.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {point.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
