import { LayoutDashboard, ReceiptText, ShieldCheck } from "lucide-react";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import DashboardPlaceholder from "@/components/dashboard/DashboardPlaceholder";

export const metadata = {
  title: "Admin Dashboard",
  description:
    "PrimeDoc administration for doctor verification, platform overview, and transaction audits.",
};

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Doctor verification",
    description:
      "Review pending doctor applications and approve or reject profiles before they go public.",
  },
  {
    icon: LayoutDashboard,
    title: "Platform overview",
    description:
      "Monitor platform revenue, users, active appointments, and top specialties at a glance.",
  },
  {
    icon: ReceiptText,
    title: "Transaction audit",
    description:
      "Inspect payment records processed through SSLCommerz across the platform.",
  },
];

export default function AdminDashboardPage() {
  return (
    <DashboardGuard allowedRoles={["admin"]}>
      <DashboardPlaceholder
        eyebrow="Admin dashboard"
        title="Platform administration"
        description="Verification queues, platform metrics, and transaction audits will live here. This protected area is ready for those tools as they launch."
        features={FEATURES}
      />
    </DashboardGuard>
  );
}
