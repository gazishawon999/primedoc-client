"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";

// Stable query keys + normalized params (fixed key order) so identical
// filters always hash to the same cache entry regardless of URL order.
export const doctorKeys = {
  all: ["doctors"],
  list: (params) => ["doctors", "list", params],
  detail: (id) => ["doctors", "detail", id],
  slots: (id, params) => ["doctors", "slots", id, params],
  departments: ["departments"],
};

function normalizeListParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    sort: params.sort || "rating_desc",
  };
  for (const key of ["search", "department", "specialization", "location", "minFee", "maxFee"]) {
    const value = params[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      normalized[key] = typeof value === "string" ? value.trim() : value;
    }
  }
  return normalized;
}

async function fetchDoctors(params) {
  const { data } = await api.get("/doctors", { params, skipAuth: true });
  return data;
}

async function fetchDepartments() {
  const { data } = await api.get("/departments", { skipAuth: true });
  return data;
}

export function useDoctors(params, options = {}) {
  const normalized = normalizeListParams(params);
  return useQuery({
    queryKey: doctorKeys.list(normalized),
    queryFn: () => fetchDoctors(normalized),
    placeholderData: (previous) => previous,
    enabled: options.enabled !== false,
  });
}

async function fetchDoctor(id) {
  const { data } = await api.get(`/doctors/${id}`, { skipAuth: true });
  return data;
}

function normalizeSlotParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };
  if (params.date) {
    normalized.date = params.date;
  }
  return normalized;
}

async function fetchPublicDoctorSlots(id, params) {
  const { data } = await api.get(`/doctors/${id}/slots`, {
    params,
    skipAuth: true,
  });
  return data;
}

function noRetryOnClientError(failureCount, error) {
  const status = error?.response?.status;
  if (status === 400 || status === 404) {
    return false;
  }
  return failureCount < 2;
}

export function useDoctor(id, options = {}) {
  return useQuery({
    queryKey: doctorKeys.detail(id),
    queryFn: () => fetchDoctor(id),
    enabled: options.enabled !== false && Boolean(id),
    retry: noRetryOnClientError,
  });
}

export function usePublicDoctorSlots(id, params = {}, options = {}) {
  const normalized = normalizeSlotParams(params);
  return useQuery({
    queryKey: doctorKeys.slots(id, normalized),
    queryFn: () => fetchPublicDoctorSlots(id, normalized),
    enabled: options.enabled !== false && Boolean(id),
    retry: noRetryOnClientError,
  });
}

export function useDepartments() {
  return useQuery({
    queryKey: doctorKeys.departments,
    queryFn: fetchDepartments,
    staleTime: 5 * 60_000,
  });
}
