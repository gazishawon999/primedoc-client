"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";

// Admin dashboard hooks (authenticated — JWT interceptor applies; the
// backend additionally enforces requireRole("admin") from the DB role).
// Responses follow the backend contract { success, data } and are
// returned as-is; components handle empty/zero states from real data.

export const adminKeys = {
  all: ["admin"],
  stats: ["admin", "stats"],
};

function noRetryOnClientError(failureCount, error) {
  const status = error?.response?.status;
  if (status === 400 || status === 403 || status === 404) {
    return false;
  }
  return failureCount < 2;
}

async function fetchAdminStats() {
  const { data } = await api.get("/admin/stats");
  return data;
}

export function useAdminStats(options = {}) {
  return useQuery({
    queryKey: adminKeys.stats,
    queryFn: fetchAdminStats,
    enabled: options.enabled !== false,
    staleTime: 60_000,
    retry: noRetryOnClientError,
  });
}
