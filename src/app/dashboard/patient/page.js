import DashboardGuard from "@/components/dashboard/DashboardGuard";
import PatientOverview from "@/components/dashboard/PatientOverview";

export const metadata = {
  title: "Patient Dashboard",
  description:
    "Your PrimeDoc patient dashboard for upcoming appointments, visit history, and payment history.",
};

export default function PatientDashboardPage() {
  return (
    <DashboardGuard allowedRoles={["patient"]}>
      <PatientOverview />
    </DashboardGuard>
  );
}
