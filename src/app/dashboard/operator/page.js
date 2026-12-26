import { BarChart3, CalendarRange, Users } from "lucide-react";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import DashboardPlaceholder from "@/components/dashboard/DashboardPlaceholder";

export const metadata = {
  title: "Doctor Dashboard",
  description:
    "PrimeDoc doctor dashboard for schedules, patient queues, and earnings. Tools arrive in later phases.",
};

const FEATURES = [
  {
    icon: CalendarRange,
    title: "Schedule & slots",
    description:
      "Create consultation slots with your fee and visit type, and manage your availability day by day.",
  },
  {
    icon: Users,
    title: "Patient queue",
    description:
      "See upcoming patients, review their visit details, and update consultation progress.",
  },
  {
    icon: BarChart3,
    title: "Analytics & earnings",
    description:
      "Track appointment volume and revenue generated through PrimeDoc.",
  },
];

export default function OperatorDashboardPage() {
  return (
    <DashboardGuard allowedRoles={["operator"]}>
      <DashboardPlaceholder
        eyebrow="Doctor / Operator dashboard"
        title="Your practice, in one place"
        description="Slot management, your patient queue, and earnings analytics are on the way. This protected area will host them as each tool launches."
        features={FEATURES}
      />
    </DashboardGuard>
  );
}
