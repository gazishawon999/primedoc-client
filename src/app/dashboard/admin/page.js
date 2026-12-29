import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AdminOverview from "@/components/admin/AdminOverview";

export const metadata = {
  title: "Admin Dashboard",
  description:
    "PrimeDoc administration for doctor verification, platform overview, and transaction audits.",
};

export default function AdminDashboardPage() {
  return (
    <DashboardGuard allowedRoles={["admin"]}>
      <AdminOverview />
    </DashboardGuard>
  );
}
