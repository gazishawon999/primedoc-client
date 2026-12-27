import DashboardGuard from "@/components/dashboard/DashboardGuard";
import OperatorOverview from "@/components/operator/OperatorOverview";

export const metadata = {
  title: "Doctor Dashboard",
  description:
    "PrimeDoc doctor dashboard for your profile, verification status, slots, and patient tools.",
};

export default function OperatorDashboardPage() {
  return (
    <DashboardGuard allowedRoles={["operator"]}>
      <OperatorOverview />
    </DashboardGuard>
  );
}
