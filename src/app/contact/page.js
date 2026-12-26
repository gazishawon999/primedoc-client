import { Mail, MapPin } from "lucide-react";
import Container from "@/components/layout/Container";
import Reveal from "@/components/shared/Reveal";

export const metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the PrimeDoc team. Our full contact page with a support form arrives in a later phase.",
};

const CONTACT_CHANNELS = [
  {
    icon: Mail,
    title: "Email us",
    description: "For support questions and feedback, reach the PrimeDoc team by email.",
    action: (
      <a
        href="mailto:support@primedoc.com"
        className="font-semibold text-primary hover:text-primary/80"
      >
        support@primedoc.com
      </a>
    ),
  },
  {
    icon: MapPin,
    title: "PrimeDoc Support",
    description: "PrimeDoc serves patients and specialists across Bangladesh.",
    action: <span className="font-medium text-foreground">Dhaka, Bangladesh</span>,
  },
];

export default function ContactPage() {
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">
            Contact
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            We are here to help
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Our full contact page — with a support form, hotlines, and map —
            arrives in a later phase. Until then, reach us through the
            channels below.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-3xl gap-5 sm:grid-cols-2">
          {CONTACT_CHANNELS.map((channel, index) => (
            <Reveal key={channel.title} delay={index * 0.08}>
              <div className="h-full rounded-2xl border bg-card p-6">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                  <channel.icon className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-lg font-semibold">{channel.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {channel.description}
                </p>
                <div className="mt-4">{channel.action}</div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.15} className="mx-auto mt-10 max-w-3xl">
          <p className="rounded-xl bg-muted/60 px-5 py-4 text-center text-sm text-muted-foreground">
            If you need urgent medical help, please contact your local emergency
            services or go to the nearest hospital — PrimeDoc bookings are not
            for emergencies.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
