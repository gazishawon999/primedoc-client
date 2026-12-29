import { Suspense } from "react";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AdminDoctorsPage from "@/components/admin/AdminDoctorsPage";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Doctor Management",
  description: "Review doctor profiles and manage verification statuses.",
};

function DoctorsFallback() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading doctor management…</span>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-6 h-11 w-full max-w-xl" />
      <Skeleton className="mt-6 h-72 rounded-2xl" />
    </div>
  );
}

export default function AdminDoctorsRoutePage() {
  return (
    <DashboardGuard allowedRoles={["admin"]}>
      <Suspense fallback={<DoctorsFallback />}>
        <AdminDoctorsPage />
      </Suspense>
    </DashboardGuard>
  );
}
