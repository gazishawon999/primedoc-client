import Link from "next/link";
import { Stethoscope } from "lucide-react";
import Container from "@/components/layout/Container";

export default function AuthLayout({ title, description, children, footer }) {
  return (
    <section className="py-12 sm:py-20">
      <Container>
        <div className="mx-auto w-full max-w-md">
          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5"
              aria-label="PrimeDoc home"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Stethoscope className="size-5" aria-hidden="true" />
              </span>
              <span className="text-2xl font-bold tracking-tight">
                Prime<span className="text-primary">Doc</span>
              </span>
            </Link>
            <h1 className="mt-6 text-3xl font-bold tracking-tight">{title}</h1>
            {description ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </p>
            ) : null}
          </div>

          <div className="mt-8 rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
            {children}
          </div>

          {footer ? (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              {footer}
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
