import Link from "next/link";
import { ArrowRight, CalendarClock } from "lucide-react";
import Container from "@/components/layout/Container";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Honest placeholder for routes whose full implementation lands in later
// phases. Used so shared navigation never dead-ends at a 404.
export default function ComingSoon({ title, description }) {
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
            <CalendarClock className="size-7" aria-hidden="true" />
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {description}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/" className={cn(buttonVariants({ size: "lg" }))}>
              Back to home
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/#departments"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              Browse departments
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
