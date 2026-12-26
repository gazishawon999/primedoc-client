import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/shared/Reveal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Placeholder body for operator/admin dashboards whose tools arrive in
// later phases. Feature cards describe planned areas only — no live data.
export default function DashboardPlaceholder({
  eyebrow,
  title,
  description,
  features,
}) {
  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          {description}
        </p>
      </Reveal>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {features.map((feature, index) => (
          <Reveal key={feature.title} delay={index * 0.08}>
            <div className="flex h-full flex-col rounded-2xl border bg-card p-5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
                <feature.icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-semibold">{feature.title}</h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
              <p className="mt-4 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Coming in a later phase
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.1}>
        <div className="mt-8 rounded-3xl border border-dashed bg-muted/40 px-6 py-10 text-center">
          <p className="font-medium">Nothing to show here yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            This dashboard is protected and ready — its tools will appear here
            as each feature is switched on. No sample records are shown.
          </p>
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "mt-5")}>
            Back to home
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
