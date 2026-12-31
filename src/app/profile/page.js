import DashboardGuard from "@/components/dashboard/DashboardGuard";
import ProfilePage from "@/components/profile/ProfilePage";

export const metadata = {
  title: "Profile Settings",
  description:
    "Manage your PrimeDoc profile photo, contact details, and bio.",
};

export default function ProfileRoutePage() {
  return (
    <DashboardGuard allowedRoles={["patient", "operator", "admin"]}>
      <ProfilePage />
    </DashboardGuard>
  );
}
