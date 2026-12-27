import DashboardGuard from "@/components/dashboard/DashboardGuard";
import OperatorSlots from "@/components/operator/OperatorSlots";

export const metadata = {
  title: "My Slots",
  description:
    "Create, edit, and delete your PrimeDoc consultation slots with fees, times, and visit types.",
};

export default function OperatorSlotsPage() {
  return (
    <DashboardGuard allowedRoles={["operator"]}>
      <OperatorSlots />
    </DashboardGuard>
  );
}
