import { Quote } from "lucide-react";
import Container from "@/components/layout/Container";
import SectionHeading from "@/components/shared/SectionHeading";
import Reveal from "@/components/shared/Reveal";

// No testimonials are shown yet: real patient stories will be published
// here once PrimeDoc consultations begin. Sample quotes are intentionally
// not presented as if they were real.
export default function Testimonials() {
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Patient stories"
          title="Stories from PrimeDoc patients"
          description="We will publish verified patient experiences here as consultations begin on the platform."
        />

        <Reveal className="mx-auto mt-12 max-w-2xl">
          <figure className="rounded-3xl border border-dashed bg-card p-8 text-center sm:p-10">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <Quote className="size-6" aria-hidden="true" />
            </span>
            <blockquote className="mt-5 text-lg font-medium text-balance">
              Patient stories are coming soon
            </blockquote>
            <figcaption className="mt-2 text-sm text-muted-foreground">
              PrimeDoc will only display genuine feedback from completed
              appointments.
            </figcaption>
          </figure>
        </Reveal>
      </Container>
    </section>
  );
}
