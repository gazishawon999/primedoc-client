import Container from "@/components/layout/Container";
import Reveal from "@/components/shared/Reveal";

export const metadata = {
  title: "About Us",
  description:
    "Learn about PrimeDoc, a healthcare appointment and doctor-discovery platform connecting patients with verified specialists.",
};

const sections = [
  {
    title: "About PrimeDoc",
    body: "PrimeDoc is a healthcare appointment and doctor-discovery platform. It helps patients find verified specialists, compare consultation fees, and book in-person or online appointments. Operators manage their profiles, schedules, and consultations, while administrators oversee verification and platform operations.",
  },
  {
    title: "Our Mission",
    body: "To make trusted specialist care easier to find, compare, and book by providing a clear, structured digital experience for patients, doctors, and administrators.",
  },
  {
    title: "Our Vision",
    body: "A healthcare ecosystem where patients can confidently discover verified specialists and manage appointments, and where doctors can manage their practice efficiently.",
  },
  {
    title: "What the Platform Offers",
    body: "Doctor discovery with department, specialization, location, and fee filters; appointment booking and management; SSLCommerz sandbox payments and receipts; patient profiles; doctor schedule and queue management; digital prescriptions and consultation notes; doctor verification and admin oversight; an AI health assistant with safety limitations; and patient feedback with doctor ratings.",
  },
  {
    title: "How PrimeDoc Works",
    body: "Find a doctor by specialty, department, or city. Pick an available slot. Complete payment securely. Attend your consultation and receive prescriptions or notes. Patients can review and rate completed visits.",
  },
  {
    title: "Platform Roles",
    body: "Patients discover doctors, book and manage appointments, pay securely, and review visits. Doctors and operators manage profiles, availability, queues, attendance, prescriptions, and analytics. Administrators verify doctors, manage departments and users, and audit appointments and transactions.",
  },
  {
    title: "Trust, Privacy, and Responsible Healthcare",
    body: "PrimeDoc is a software platform, not a hospital, clinic, emergency service, or licensed medical provider. Medical decisions remain the responsibility of qualified professionals. The AI health assistant provides informational guidance only and does not replace professional medical advice. For emergencies, call Bangladesh National Emergency Service 999.",
  },
];

export default function AboutPage() {
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">About</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">About PrimeDoc</h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            PrimeDoc is a healthcare appointment and doctor-discovery platform built to connect
            patients with verified specialists.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 max-w-3xl space-y-8">
          {sections.map((section) => (
            <Reveal key={section.title}>
              <article className="rounded-2xl border bg-card p-6 sm:p-8">
                <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">{section.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
