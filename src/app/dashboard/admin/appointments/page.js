import { Suspense } from "react";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AdminAppointmentsPage from "@/components/admin/AdminAppointmentsPage";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Appointment Audit",
  description: "Read-only oversight of all platform appointments.",
};

function AppointmentsFallback() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading appointment audit…</span>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-6 h-11 w-full max-w-xl" />
      <Skeleton className="mt-6 h-72 rounded-2xl" />
    </div>
  );
}

export default function AdminAppointmentsRoutePage() {
  return (
    <DashboardGuard allowedRoles={["admin"]}>
      <Suspense fallback={<AppointmentsFallback />}>
        <AdminAppointmentsPage />
      </Suspense>
    </DashboardGuard>
  );
}
