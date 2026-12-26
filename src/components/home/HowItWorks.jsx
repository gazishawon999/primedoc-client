import {
  CalendarCheck,
  CreditCard,
  Search,
  Video,
} from "lucide-react";
import Container from "@/components/layout/Container";
import SectionHeading from "@/components/shared/SectionHeading";
import Reveal from "@/components/shared/Reveal";

const STEPS = [
  {
    icon: Search,
    title: "Find a specialist",
    description:
      "Search by specialty, condition, city, or fee to compare verified doctor profiles.",
  },
  {
    icon: CalendarCheck,
    title: "Pick a time slot",
    description:
      "Choose an in-person or online consultation time that fits your schedule.",
  },
  {
    icon: CreditCard,
    title: "Pay securely",
    description:
      "Confirm your booking with protected checkout and a clear fee shown up front.",
  },
  {
    icon: Video,
    title: "Get consultation",
    description:
      "Meet your doctor and keep your appointment details and history in one place.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="How PrimeDoc works"
          title="Booking care in four simple steps"
          description="From finding the right department to meeting your doctor — PrimeDoc keeps every step clear."
        />

        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.08}>
              <li className="relative text-center lg:text-left">
                <div className="relative mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground lg:mx-0">
                  <step.icon className="size-6" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-background text-xs font-bold text-primary ring-2 ring-primary/30"
                  >
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
