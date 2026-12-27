"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

// Operator's own doctor profile (authenticated — JWT interceptor applies).
// A 404 from GET /my-profile is the expected "no profile yet" state, not a
// failure, so queries do not retry 400/403/404 responses.

export const doctorProfileKeys = {
  own: ["doctors", "my-profile"],
};

function noRetryOnClientError(failureCount, error) {
  const status = error?.response?.status;
  if (status === 400 || status === 403 || status === 404) {
    return false;
  }
  return failureCount < 2;
}

async function fetchOwnDoctorProfile() {
  const { data } = await api.get("/doctors/my-profile");
  return data;
}

async function createDoctorProfile(payload) {
  const { data } = await api.post("/doctors/my-profile", payload);
  return data;
}

export function useOwnDoctorProfile(options = {}) {
  return useQuery({
    queryKey: doctorProfileKeys.own,
    queryFn: fetchOwnDoctorProfile,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

export function useCreateDoctorProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createDoctorProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: doctorProfileKeys.own });
    },
  });
}

// --- Own consultation slots -------------------------------------------------
// Authenticated operator endpoints (JWT interceptor applies; no skipAuth).
// Mutations invalidate both the owner's slot list and the matching public
// doctor-slot queries so catalog/detail availability stays accurate.

export const operatorSlotKeys = {
  ownList: (params) => ["doctors", "my-profile", "slots", params],
};

function normalizeOwnSlotParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };
  if (params.date) normalized.date = params.date;
  return normalized;
}

function invalidateSlotQueries(queryClient, doctorId) {
  queryClient.invalidateQueries({ queryKey: ["doctors", "my-profile", "slots"] });
  if (doctorId) {
    queryClient.invalidateQueries({ queryKey: ["doctors", "slots", doctorId] });
  }
}

async function fetchOwnSlots(params) {
  const { data } = await api.get("/doctors/my-profile/slots", { params });
  return data;
}

async function createSlot(payload) {
  const { data } = await api.post("/doctors/my-profile/slots", payload);
  return data;
}

async function updateSlot({ slotId, doctorId: _doctorId, ...patch }) {
  const { data } = await api.patch(`/doctors/my-profile/slots/${slotId}`, patch);
  return data;
}

async function deleteSlot({ slotId }) {
  const { data } = await api.delete(`/doctors/my-profile/slots/${slotId}`);
  return data;
}

export function useOwnSlots(params = {}, options = {}) {
  const normalized = normalizeOwnSlotParams(params);
  return useQuery({
    queryKey: operatorSlotKeys.ownList(normalized),
    queryFn: () => fetchOwnSlots(normalized),
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

export function useCreateSlot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSlot,
    onSuccess: (payload) => {
      invalidateSlotQueries(queryClient, payload?.data?.doctorId);
    },
    onError: (error, variables) => {
      if (error?.response?.status === 409) {
        invalidateSlotQueries(queryClient, variables?.doctorId);
      }
    },
  });
}

export function useUpdateSlot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSlot,
    onSuccess: (payload, variables) => {
      invalidateSlotQueries(
        queryClient,
        payload?.data?.doctorId || variables.doctorId,
      );
    },
    onError: (error, variables) => {
      if (error?.response?.status === 409) {
        invalidateSlotQueries(queryClient, variables.doctorId);
      }
    },
  });
}

export function useDeleteSlot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSlot,
    onSuccess: (_payload, variables) => {
      invalidateSlotQueries(queryClient, variables.doctorId);
    },
    onError: (error, variables) => {
      if (error?.response?.status === 409) {
        invalidateSlotQueries(queryClient, variables.doctorId);
      }
    },
  });
}
