import { Suspense } from "react";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AdminDepartmentsPage from "@/components/admin/AdminDepartmentsPage";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Department Management",
  description: "Create, edit, and manage platform departments.",
};

function DepartmentsFallback() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading department management…</span>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-6 h-11 w-full max-w-xl" />
      <Skeleton className="mt-6 h-72 rounded-2xl" />
    </div>
  );
}

export default function AdminDepartmentsRoutePage() {
  return (
    <DashboardGuard allowedRoles={["admin"]}>
      <Suspense fallback={<DepartmentsFallback />}>
        <AdminDepartmentsPage />
      </Suspense>
    </DashboardGuard>
  );
}
