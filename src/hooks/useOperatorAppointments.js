"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

// Operator appointment queue hooks (authenticated — JWT interceptor
// applies; ownership is enforced server-side from req.user.id).
// Responses follow the backend contract { success, data, pagination? }.

export const operatorAppointmentKeys = {
  all: ["operator-appointments"],
  list: (params) => ["operator-appointments", "list", params],
  detail: (id) => ["operator-appointments", "detail", id],
};

function normalizeListParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };
  if (params.status) normalized.status = params.status;
  if (params.date) normalized.date = params.date;
  return normalized;
}

function noRetryOnClientError(failureCount, error) {
  const status = error?.response?.status;
  if (status === 400 || status === 404) {
    return false;
  }
  return failureCount < 2;
}

async function fetchOperatorAppointments(params) {
  const { data } = await api.get("/operator/appointments", { params });
  return data;
}

async function fetchOperatorAppointment(id) {
  const { data } = await api.get(`/operator/appointments/${id}`);
  return data;
}

async function transitionOperatorAppointment({ appointmentId, targetStatus }) {
  // Only { status } is sent — ownership/scope is derived from the JWT and
  // payment fields are never accepted by the backend.
  const { data } = await api.patch(`/operator/appointments/${appointmentId}/status`, {
    status: targetStatus,
  });
  return data;
}

export function useOperatorAppointments(params = {}, options = {}) {
  const normalized = normalizeListParams(params);
  return useQuery({
    queryKey: operatorAppointmentKeys.list(normalized),
    queryFn: () => fetchOperatorAppointments(normalized),
    placeholderData: (previous) => previous,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

export function useOperatorAppointment(id, options = {}) {
  return useQuery({
    queryKey: operatorAppointmentKeys.detail(id),
    queryFn: () => fetchOperatorAppointment(id),
    enabled: options.enabled !== false && Boolean(id),
    retry: noRetryOnClientError,
  });
}

export function useTransitionOperatorAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: transitionOperatorAppointment,
    onSuccess: (_payload, variables) => {
      queryClient.invalidateQueries({ queryKey: operatorAppointmentKeys.all });
      queryClient.invalidateQueries({
        queryKey: operatorAppointmentKeys.detail(variables.appointmentId),
      });
    },
    onError: (error, variables) => {
      // Conflict (already transitioned / races): refresh authoritative
      // queue + detail state so the UI converges with the backend.
      if (error?.response?.status === 409) {
        queryClient.invalidateQueries({ queryKey: operatorAppointmentKeys.all });
        queryClient.invalidateQueries({
          queryKey: operatorAppointmentKeys.detail(variables.appointmentId),
        });
      }
    },
  });
}
