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
  notes: (id) => ["operator-appointments", "notes", id],
  prescription: (id) => ["operator-appointments", "prescription", id],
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

// Notes/prescription GETs answer 404 both when no record exists yet and
// when the appointment is not owned (indistinguishable by design). Return
// null for that empty state instead of surfacing a retrying error query.
async function fetchOperatorRecord(url) {
  try {
    const { data } = await api.get(url);
    return data;
  } catch (error) {
    if (error?.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

async function fetchOperatorConsultationNotes(id) {
  return fetchOperatorRecord(`/operator/appointments/${id}/consultation-notes`);
}

async function fetchOperatorPrescription(id) {
  return fetchOperatorRecord(`/operator/appointments/${id}/prescription`);
}

async function transitionOperatorAppointment({ appointmentId, targetStatus }) {
  // Only { status } is sent — ownership/scope is derived from the JWT and
  // payment fields are never accepted by the backend.
  const { data } = await api.patch(`/operator/appointments/${appointmentId}/status`, {
    status: targetStatus,
  });
  return data;
}

async function markAttendance({ appointmentId, attended }) {
  const { data } = await api.patch(`/operator/appointments/${appointmentId}/attendance`, {
    attended,
  });
  return data;
}

async function saveConsultationNotes({ appointmentId, text }) {
  const { data } = await api.put(`/operator/appointments/${appointmentId}/consultation-notes`, {
    text,
  });
  return data;
}

async function createPrescription({ appointmentId, text, items }) {
  // items is optional; omit it entirely when empty (backend rejects []).
  const body = { text };
  if (items?.length) {
    body.items = items;
  }
  const { data } = await api.post(`/operator/appointments/${appointmentId}/prescription`, body);
  return data;
}

// Refresh the appointment detail plus (optionally) its notes/prescription
// record after a mutation — or after a 409 conflict, mirroring the status
// transition mutation above so the UI converges on backend truth.
function invalidateOperatorAppointment(queryClient, appointmentId, recordQueryKey) {
  queryClient.invalidateQueries({ queryKey: operatorAppointmentKeys.all });
  queryClient.invalidateQueries({
    queryKey: operatorAppointmentKeys.detail(appointmentId),
  });
  if (recordQueryKey) {
    queryClient.invalidateQueries({ queryKey: recordQueryKey });
  }
}

function useOperatorRecordMutation(mutationFn, getRecordKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (_payload, variables) => {
      invalidateOperatorAppointment(
        queryClient,
        variables.appointmentId,
        getRecordKey?.(variables.appointmentId),
      );
    },
    onError: (error, variables) => {
      if (error?.response?.status === 409) {
        invalidateOperatorAppointment(
          queryClient,
          variables.appointmentId,
          getRecordKey?.(variables.appointmentId),
        );
      }
    },
  });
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

export function useMarkAttendance() {
  return useOperatorRecordMutation(markAttendance);
}

export function useConsultationNotes(id, options = {}) {
  return useQuery({
    queryKey: operatorAppointmentKeys.notes(id),
    queryFn: () => fetchOperatorConsultationNotes(id),
    enabled: options.enabled !== false && Boolean(id),
    retry: noRetryOnClientError,
  });
}

export function useSaveConsultationNotes() {
  return useOperatorRecordMutation(saveConsultationNotes, (appointmentId) =>
    operatorAppointmentKeys.notes(appointmentId),
  );
}

export function useOperatorPrescription(id, options = {}) {
  return useQuery({
    queryKey: operatorAppointmentKeys.prescription(id),
    queryFn: () => fetchOperatorPrescription(id),
    enabled: options.enabled !== false && Boolean(id),
    retry: noRetryOnClientError,
  });
}

export function useCreatePrescription() {
  return useOperatorRecordMutation(createPrescription, (appointmentId) =>
    operatorAppointmentKeys.prescription(appointmentId),
  );
}
