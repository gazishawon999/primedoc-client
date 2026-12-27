import DoctorDetail from "@/components/doctors/DoctorDetail";

// Dynamic route with runtime client data: allow blocking rendering
// instead of static prerendering (Next.js 16 cacheComponents rule).
export const instant = false;

export const metadata = {
  title: "Doctor Profile",
  description:
    "View a verified specialist's PrimeDoc profile, qualifications, fee, and available consultation slots.",
};

// Next.js 16: params is a promise in page props. The id is handed to the
// client detail component, which fetches via TanStack Query.
export default async function DoctorDetailPage({ params }) {
  const { id } = await params;
  // Keyed by id so navigating between doctors remounts the detail view
  // and resets component-local state (e.g. avatar image errors).
  return <DoctorDetail key={id} doctorId={id} />;
}
