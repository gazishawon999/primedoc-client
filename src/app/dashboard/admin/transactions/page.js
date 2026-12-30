import { Suspense } from "react";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AdminTransactionsPage from "@/components/admin/AdminTransactionsPage";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Transaction Audit",
  description: "Monitor all SSLCommerz sandbox payment records across the platform.",
};

function TransactionsFallback() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading transaction audit…</span>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-6 h-11 w-full max-w-xl" />
      <Skeleton className="mt-6 h-72 rounded-2xl" />
    </div>
  );
}

export default function AdminTransactionsRoutePage() {
  return (
    <DashboardGuard allowedRoles={["admin"]}>
      <Suspense fallback={<TransactionsFallback />}>
        <AdminTransactionsPage />
      </Suspense>
    </DashboardGuard>
  );
}
