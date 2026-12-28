"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { doctorKeys } from "./useDoctors";

// Patient appointment hooks (authenticated — no skipAuth, so the shared
// Axios interceptor attaches/refreshes the Bearer JWT). Response payloads
// follow the backend contract { success, data, pagination? }.

export const appointmentKeys = {
  patientAll: ["appointments", "patient"],
  patientList: (params) => ["appointments", "patient", "list", params],
  patientDetail: (id) => ["appointments", "detail", id],
  paymentStatus: (id) => ["appointments", "payment-status", id],
  prescription: (id) => ["appointments", "prescription", id],
};

function normalizeAppointmentListParams(params = {}) {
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

async function fetchPatientAppointments(params) {
  const { data } = await api.get("/appointments", { params });
  return data;
}

async function fetchPatientAppointment(id) {
  const { data } = await api.get(`/appointments/${id}`);
  return data;
}

async function createAppointment({ slotId, symptoms }) {
  // Only slotId (+ optional symptoms) is ever sent — amount, patient, and
  // status fields are server-controlled (backend rejects them).
  const body = { slotId };
  if (symptoms?.trim()) {
    body.symptoms = symptoms.trim();
  }
  const { data } = await api.post("/appointments", body);
  return data;
}

export function usePatientAppointments(params = {}, options = {}) {
  const normalized = normalizeAppointmentListParams(params);
  return useQuery({
    queryKey: appointmentKeys.patientList(normalized),
    queryFn: () => fetchPatientAppointments(normalized),
    placeholderData: (previous) => previous,
    enabled: options.enabled !== false,
  });
}

export function usePatientAppointment(id, options = {}) {
  return useQuery({
    queryKey: appointmentKeys.patientDetail(id),
    queryFn: () => fetchPatientAppointment(id),
    enabled: options.enabled !== false && Boolean(id),
    retry: noRetryOnClientError,
  });
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAppointment,
    onSuccess: (payload, variables) => {
      queryClient.invalidateQueries({ queryKey: appointmentKeys.patientAll });
      if (variables.doctorId) {
        queryClient.invalidateQueries({
          queryKey: ["doctors", "slots", variables.doctorId],
        });
        queryClient.invalidateQueries({
          queryKey: doctorKeys.detail(variables.doctorId),
        });
      }
      if (payload?.data?.id) {
        queryClient.invalidateQueries({
          queryKey: appointmentKeys.patientDetail(payload.data.id),
        });
      }
    },
    onError: (error, variables) => {
      // Slot conflict: refresh availability so the taken slot disappears.
      if (error?.response?.status === 409 && variables.doctorId) {
        queryClient.invalidateQueries({
          queryKey: ["doctors", "slots", variables.doctorId],
        });
      }
    },
  });
}

async function fetchPaymentStatus(id) {
  const { data } = await api.get(`/appointments/${id}/payment-status`);
  return data;
}

async function fetchPatientPrescription(id) {
  try {
    const { data } = await api.get(`/appointments/${id}/prescription`);
    return data;
  } catch (error) {
    // 404 = no prescription issued yet (or not the caller's appointment —
    // indistinguishable by design); surface the empty state as null
    // instead of a retrying error query.
    if (error?.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

async function initiatePayment(appointmentId) {
  // No body fields: the amount comes from the stored appointment fee and
  // the attempt is created server-side. Returns { gatewayUrl, tranId }.
  const { data } = await api.post(`/appointments/${appointmentId}/payments`, {});
  return data;
}

export function usePaymentStatus(id, options = {}) {
  return useQuery({
    queryKey: appointmentKeys.paymentStatus(id),
    queryFn: () => fetchPaymentStatus(id),
    enabled: options.enabled !== false && Boolean(id),
    refetchInterval: options.refetchInterval,
    retry: noRetryOnClientError,
  });
}

export function usePatientPrescription(id, options = {}) {
  return useQuery({
    queryKey: appointmentKeys.prescription(id),
    queryFn: () => fetchPatientPrescription(id),
    enabled: options.enabled !== false && Boolean(id),
    retry: noRetryOnClientError,
  });
}

async function cancelAppointment({ appointmentId }) {
  const { data } = await api.patch(`/appointments/${appointmentId}/cancel`, {});
  return data;
}

export function useCancelAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelAppointment,
    onSuccess: (_payload, variables) => {
      queryClient.invalidateQueries({ queryKey: appointmentKeys.patientAll });
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.patientDetail(variables.appointmentId),
      });
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.paymentStatus(variables.appointmentId),
      });
      if (variables.doctorId) {
        // The slot is released, so public availability changes too.
        queryClient.invalidateQueries({
          queryKey: ["doctors", "slots", variables.doctorId],
        });
      }
    },
    onError: (error, variables) => {
      // Conflict (paid/started/already cancelled): refresh authoritative
      // state so the UI reflects the backend's current record.
      if (error?.response?.status === 409) {
        queryClient.invalidateQueries({ queryKey: appointmentKeys.patientAll });
        queryClient.invalidateQueries({
          queryKey: appointmentKeys.patientDetail(variables.appointmentId),
        });
        queryClient.invalidateQueries({
          queryKey: appointmentKeys.paymentStatus(variables.appointmentId),
        });
      }
    },
  });
}

export function useInitiatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: initiatePayment,
    onSuccess: (_payload, appointmentId) => {
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.paymentStatus(appointmentId),
      });
      queryClient.invalidateQueries({ queryKey: appointmentKeys.patientAll });
    },
  });
}
