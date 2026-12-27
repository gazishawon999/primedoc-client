import DashboardGuard from "@/components/dashboard/DashboardGuard";
import OperatorAppointmentDetail from "@/components/operator/OperatorAppointmentDetail";

// Dynamic route with runtime client data: allow blocking rendering
// instead of static prerendering (Next.js 16 cacheComponents rule).
export const instant = false;

export const metadata = {
  title: "Appointment Details",
  description: "View a patient appointment and update its consultation status.",
};

export default async function OperatorAppointmentDetailPage({ params }) {
  const { id } = await params;
  return (
    <DashboardGuard allowedRoles={["operator"]}>
      <OperatorAppointmentDetail key={id} appointmentId={id} />
    </DashboardGuard>
  );
}
