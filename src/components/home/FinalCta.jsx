import Link from "next/link";
import { Stethoscope } from "lucide-react";
import Container from "@/components/layout/Container";
import Reveal from "@/components/shared/Reveal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function FinalCta() {
  return (
    <section aria-labelledby="final-cta-heading" className="pb-16 sm:pb-24">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-white/10 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-16 size-64 rounded-full bg-black/10 blur-2xl"
            />
            <div className="relative mx-auto max-w-2xl">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-white/15">
                <Stethoscope className="size-6" aria-hidden="true" />
              </span>
              <h2
                id="final-cta-heading"
                className="mt-6 text-3xl font-bold tracking-tight text-balance sm:text-4xl"
              >
                Ready to find your specialist?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-primary-foreground/85 sm:text-lg">
                Browse departments, compare clear consultation fees, and book
                a time that works for you — PrimeDoc is bringing trusted care
                one step closer.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/doctors"
                  className={cn(
                    buttonVariants({ variant: "secondary", size: "lg" }),
                    "min-w-44",
                  )}
                >
                  Browse doctors
                </Link>
                <Link
                  href="/#how-it-works"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "min-w-44 border-white/40 bg-transparent text-primary-foreground hover:bg-white/10 hover:text-primary-foreground",
                  )}
                >
                  How PrimeDoc works
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
