import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  HeartPulse,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import Container from "@/components/layout/Container";
import SectionHeading from "@/components/shared/SectionHeading";
import Reveal from "@/components/shared/Reveal";

const DEPARTMENTS = [
  {
    icon: HeartPulse,
    name: "Cardiology",
    slug: "cardiology",
    description: "Heart conditions, cholesterol, and cardiac risk care.",
  },
  {
    icon: Brain,
    name: "Neurology",
    description: "Headaches, stroke recovery, and nerve disorders.",
    slug: "neurology",
  },
  {
    icon: Baby,
    name: "Pediatrics",
    description: "Immunisation, growth checks, and child health.",
    slug: "pediatrics",
  },
  {
    icon: Sparkles,
    name: "Dermatology",
    description: "Acne, eczema, hair, and skin treatment plans.",
    slug: "dermatology",
  },
  {
    icon: Bone,
    name: "Orthopedics",
    description: "Bone, joint, muscle, and sports injury care.",
    slug: "orthopedics",
  },
  {
    icon: Stethoscope,
    name: "General Medicine",
    description: "Everyday illness, check-ups, and referrals.",
    slug: "general-medicine",
  },
];

export default function Departments() {
  return (
    <section id="departments" className="scroll-mt-20 bg-muted/40 py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Departments"
          title="Browse by department"
          description="Start with the kind of care you need. Each department will list its verified specialists with fees and live availability."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((department, index) => (
            <Reveal key={department.slug} delay={index * 0.06}>
              <Link
                href={`/doctors?department=${department.slug}`}
                className="group flex h-full items-start gap-4 rounded-2xl border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
                  <department.icon className="size-6" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-semibold">
                    {department.name}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                    {department.description}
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
          ))}
        </div>
      </Container>
    </section>
  );
}
