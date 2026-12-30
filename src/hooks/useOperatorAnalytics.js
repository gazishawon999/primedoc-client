"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";

// Operator analytics (Challenge 1): aggregates over the caller's own
// appointments and validated payments. Authenticated — the backend
// scopes every aggregation by doctorUserId from the JWT and enforces
// the operator role. Responses follow { success, data } and are
// returned as-is; the UI handles zero/empty states from real data.

export const operatorAnalyticsKeys = {
  all: ["operator"],
  analytics: ["operator", "analytics"],
};

function noRetryOnClientError(failureCount, error) {
  const status = error?.response?.status;
  if (status === 400 || status === 403 || status === 404) {
    return false;
  }
  return failureCount < 2;
}

async function fetchOperatorAnalytics() {
  const { data } = await api.get("/analytics/operator");
  return data;
}

export function useOperatorAnalytics(options = {}) {
  return useQuery({
    queryKey: operatorAnalyticsKeys.analytics,
    queryFn: fetchOperatorAnalytics,
    enabled: options.enabled !== false,
    staleTime: 60_000,
    retry: noRetryOnClientError,
  });
}
