import DashboardGuard from "@/components/dashboard/DashboardGuard";
import PatientAppointmentsList from "@/components/appointments/PatientAppointmentsList";

export const metadata = {
  title: "My Appointments",
  description: "View and manage your PrimeDoc patient appointments and payments.",
};

export default function PatientAppointmentsPage() {
  return (
    <DashboardGuard allowedRoles={["patient"]}>
      <PatientAppointmentsList />
    </DashboardGuard>
  );
}
