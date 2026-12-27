import { Suspense } from "react";
import Container from "@/components/layout/Container";
import DoctorCatalog from "@/components/doctors/DoctorCatalog";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Find a Doctor",
  description:
    "Search verified specialists on PrimeDoc by department, specialty, city, and consultation fee.",
};

function CatalogFallback() {
  return (
    <Container className="py-10 sm:py-14">
      <div className="max-w-2xl space-y-3" aria-hidden="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-80 max-w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <Skeleton className="h-96 rounded-2xl" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-52 rounded-2xl" />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading doctors…</span>
    </Container>
  );
}

export default function DoctorsPage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <DoctorCatalog />
    </Suspense>
  );
}
