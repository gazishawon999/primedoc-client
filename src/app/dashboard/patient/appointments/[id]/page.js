import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AppointmentDetail from "@/components/appointments/AppointmentDetail";

// Dynamic route with runtime client data: allow blocking rendering
// instead of static prerendering (Next.js 16 cacheComponents rule).
export const instant = false;

export const metadata = {
  title: "Appointment Details",
  description: "View your PrimeDoc appointment, payment status, and actions.",
};

export default async function PatientAppointmentDetailPage({ params }) {
  const { id } = await params;
  return (
    <DashboardGuard allowedRoles={["patient"]}>
      <AppointmentDetail key={id} appointmentId={id} />
    </DashboardGuard>
  );
}
