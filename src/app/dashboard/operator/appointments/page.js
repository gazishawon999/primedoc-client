import DashboardGuard from "@/components/dashboard/DashboardGuard";
import OperatorAppointmentsList from "@/components/operator/OperatorAppointmentsList";

export const metadata = {
  title: "Patient Queue",
  description: "Your PrimeDoc patient appointment queue with statuses and payments.",
};

export default function OperatorAppointmentsPage() {
  return (
    <DashboardGuard allowedRoles={["operator"]}>
      <OperatorAppointmentsList />
    </DashboardGuard>
  );
}
