import Link from "next/link";
import { ArrowRight, Baby, Brain, HeartPulse, Sparkles } from "lucide-react";
import Container from "@/components/layout/Container";
import SectionHeading from "@/components/shared/SectionHeading";
import Reveal from "@/components/shared/Reveal";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

// Illustrative specialty previews only — no doctor names, photos, ratings,
// or counts. Real featured doctors will replace these cards via API data.
const PREVIEWS = [
  {
    icon: HeartPulse,
    specialty: "Cardiology",
    description: "Heart health, rhythm, and blood-pressure care.",
    department: "cardiology",
  },
  {
    icon: Brain,
    specialty: "Neurology",
    description: "Brain, spine, and nervous-system conditions.",
    department: "neurology",
  },
  {
    icon: Baby,
    specialty: "Pediatrics",
    description: "Care for infants, children, and teenagers.",
    department: "pediatrics",
  },
  {
    icon: Sparkles,
    specialty: "Dermatology",
    description: "Skin, hair, and nail health support.",
    department: "dermatology",
  },
];

export default function FeaturedDoctors() {
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Featured specialists"
          title="Specialists patients can trust"
          description="Doctor profiles will appear here once specialists complete verification. The cards below preview the specialties arriving first."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PREVIEWS.map((preview, index) => (
            <Reveal key={preview.specialty} delay={index * 0.08}>
              <Card className="group h-full transition-shadow hover:shadow-md">
                <CardContent>
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                      <preview.icon className="size-6" aria-hidden="true" />
                    </span>
                    <Badge variant="secondary">Preview</Badge>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold">
                    {preview.specialty}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {preview.description}
                  </p>
                  <Link
                    href={`/doctors?department=${preview.department}`}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
                  >
                    Browse specialists
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1} className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Illustrative previews — live featured doctors will be loaded from
            PrimeDoc as profiles are verified.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
