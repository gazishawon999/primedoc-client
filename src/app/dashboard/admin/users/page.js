import { Suspense } from "react";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AdminUsersPage from "@/components/admin/AdminUsersPage";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "User Management",
  description: "Search platform users and manage their roles.",
};

function UsersFallback() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading user management…</span>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-6 h-11 w-full max-w-xl" />
      <Skeleton className="mt-6 h-72 rounded-2xl" />
    </div>
  );
}

export default function AdminUsersRoutePage() {
  return (
    <DashboardGuard allowedRoles={["admin"]}>
      <Suspense fallback={<UsersFallback />}>
        <AdminUsersPage />
      </Suspense>
    </DashboardGuard>
  );
}
