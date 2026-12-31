"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

// Admin dashboard hooks (authenticated — JWT interceptor applies; the
// backend additionally enforces requireRole("admin") from the DB role).
// Responses follow the backend contract { success, data } and are
// returned as-is; components handle empty/zero states from real data.

export const adminKeys = {
  all: ["admin"],
  stats: ["admin", "stats"],
  doctors: (params) => ["admin", "doctors", params],
  users: (params) => ["admin", "users", params],
  payments: (params) => ["admin", "payments", params],
  doctorDocuments: (doctorId) => ["admin", "doctors", doctorId, "documents"],
  departments: ["admin", "departments"],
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

// --- Doctor verification management ----------------------------------------

function normalizeAdminDoctorParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
  };
  if (params.verificationStatus) normalized.verificationStatus = params.verificationStatus;
  if (params.search?.trim()) normalized.search = params.search.trim();
  if (params.department) normalized.department = params.department;
  if (params.specialization?.trim()) normalized.specialization = params.specialization.trim();
  if (params.sort) normalized.sort = params.sort;
  return normalized;
}

async function fetchAdminDoctors(params) {
  const { data } = await api.get("/admin/doctors", { params });
  return data;
}

export function useAdminDoctors(params = {}, options = {}) {
  const normalized = normalizeAdminDoctorParams(params);
  return useQuery({
    queryKey: adminKeys.doctors(normalized),
    queryFn: () => fetchAdminDoctors(normalized),
    placeholderData: (previous) => previous,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

async function approveDoctor({ doctorId }) {
  const { data } = await api.patch(`/admin/doctors/${doctorId}/approve`, {});
  return data;
}

async function rejectDoctor({ doctorId, reason }) {
  const { data } = await api.patch(`/admin/doctors/${doctorId}/reject`, { reason });
  return data;
}

async function suspendDoctor({ doctorId }) {
  const { data } = await api.patch(`/admin/doctors/${doctorId}/suspend`, {});
  return data;
}

async function reactivateDoctor({ doctorId }) {
  const { data } = await api.patch(`/admin/doctors/${doctorId}/reactivate`, {});
  return data;
}

// Decisions change the queue and the overview totals, so refresh the whole
// admin namespace on success — and on 409, so the UI converges on the
// backend's current status (mirrors the operator transition pattern).
function useAdminDoctorDecision(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
    },
    onError: (error) => {
      if (error?.response?.status === 409) {
        queryClient.invalidateQueries({ queryKey: adminKeys.all });
      }
    },
  });
}

export function useApproveDoctor() {
  return useAdminDoctorDecision(approveDoctor);
}

export function useRejectDoctor() {
  return useAdminDoctorDecision(rejectDoctor);
}

export function useSuspendDoctor() {
  return useAdminDoctorDecision(suspendDoctor);
}

export function useReactivateDoctor() {
  return useAdminDoctorDecision(reactivateDoctor);
}

// --- User & role management --------------------------------------------------

function normalizeAdminUserParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
  };
  if (params.role) normalized.role = params.role;
  if (typeof params.suspended === "boolean") normalized.suspended = String(params.suspended);
  if (params.search?.trim()) normalized.search = params.search.trim();
  if (params.sort) normalized.sort = params.sort;
  return normalized;
}

async function fetchAdminUsers(params) {
  const { data } = await api.get("/admin/users", { params });
  return data;
}

export function useAdminUsers(params = {}, options = {}) {
  const normalized = normalizeAdminUserParams(params);
  return useQuery({
    queryKey: adminKeys.users(normalized),
    queryFn: () => fetchAdminUsers(normalized),
    placeholderData: (previous) => previous,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

async function updateUserRole({ userId, role }) {
  const { data } = await api.patch(`/admin/users/${userId}/role`, { role });
  return data;
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
    },
    onError: (error) => {
      if (error?.response?.status === 409) {
        queryClient.invalidateQueries({ queryKey: adminKeys.all });
      }
    },
  });
}

async function suspendUser({ userId, reason }) {
  const { data } = await api.patch(`/admin/users/${userId}/suspend`, { reason });
  return data;
}

async function reactivateUser({ userId }) {
  const { data } = await api.patch(`/admin/users/${userId}/reactivate`, {});
  return data;
}

export function useSuspendUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: suspendUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
    },
    onError: (error) => {
      if (error?.response?.status === 409) {
        queryClient.invalidateQueries({ queryKey: adminKeys.all });
      }
    },
  });
}

export function useReactivateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reactivateUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
    },
    onError: (error) => {
      if (error?.response?.status === 409) {
        queryClient.invalidateQueries({ queryKey: adminKeys.all });
      }
    },
  });
}

// --- Transaction audit (read-only) -------------------------------------------

function normalizeAdminPaymentParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
  };
  if (params.status) normalized.status = params.status;
  if (params.from) normalized.from = params.from;
  if (params.to) normalized.to = params.to;
  if (params.search?.trim()) normalized.search = params.search.trim();
  if (params.sort) normalized.sort = params.sort;
  return normalized;
}

async function fetchAdminPayments(params) {
  const { data } = await api.get("/admin/payments", { params });
  return data;
}

export function useAdminPayments(params = {}, options = {}) {
  const normalized = normalizeAdminPaymentParams(params);
  return useQuery({
    queryKey: adminKeys.payments(normalized),
    queryFn: () => fetchAdminPayments(normalized),
    placeholderData: (previous) => previous,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}
// --- Admin doctor document review (private license / certificate) -----------

async function fetchAdminDoctorDocuments(doctorId) {
  const { data } = await api.get("/admin/doctors/" + doctorId + "/documents");
  return data;
}

export function useAdminDoctorDocuments(doctorId, options = {}) {
  return useQuery({
    queryKey: adminKeys.doctorDocuments(doctorId),
    queryFn: () => fetchAdminDoctorDocuments(doctorId),
    enabled: options.enabled !== false && Boolean(doctorId),
    retry: noRetryOnClientError,
  });
}

function parseContentDispositionFilename(header) {
  if (typeof header !== "string") return null;
  const match = header.match(/filename="([^"]+)"/i);
  return match ? match[1] : null;
}

async function parseBlobErrorMessage(blob) {
  if (!(blob instanceof Blob)) return null;
  try {
    const text = await blob.text();
    const parsed = JSON.parse(text);
    return typeof parsed?.message === "string" ? parsed.message : null;
  } catch {
    return null;
  }
}

export async function downloadAdminDoctorDocument({ doctorId, kind }) {
  let response;
  try {
    response = await api.get("/admin/doctors/" + doctorId + "/documents/" + kind, {
      responseType: "blob",
    });
  } catch (error) {
    const errorBlob = error?.response?.data;
    if (errorBlob instanceof Blob) {
      const message = await parseBlobErrorMessage(errorBlob);
      const status = error.response?.status;
      const normalized = new Error(message || "Could not download the document");
      normalized.status = status;
      normalized.response = { status, data: message ? { message } : {} };
      throw normalized;
    }
    throw error;
  }
  const headerType = response.headers?.["content-type"] || "application/octet-stream";
  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: headerType });
  return {
    kind,
    blob,
    contentType: blob.type || headerType,
    filename:
      parseContentDispositionFilename(response.headers?.["content-disposition"]) ||
      "doctor-" + kind,
  };
}
// --- Admin department management ---------------------------------------------

async function fetchAdminDepartments() {
  const { data } = await api.get("/admin/departments");
  return data;
}

export function useAdminDepartments(options = {}) {
  return useQuery({
    queryKey: adminKeys.departments,
    queryFn: fetchAdminDepartments,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

async function createAdminDepartment(payload) {
  const { data } = await api.post("/admin/departments", payload);
  return data;
}

async function updateAdminDepartment({ id, ...patch }) {
  const { data } = await api.patch(`/admin/departments/${id}`, patch);
  return data;
}

async function deleteAdminDepartment({ id }) {
  const { data } = await api.delete(`/admin/departments/${id}`);
  return data;
}

export function useCreateAdminDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.departments });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
  });
}

export function useUpdateAdminDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.departments });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
  });
}

export function useDeleteAdminDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.departments });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
  });
}
// --- Admin global appointment audit (read-only) ------------------------------

export const adminAppointmentKeys = {
  list: (params) => ["admin", "appointments", params],
};

function normalizeAdminAppointmentParams(params = {}) {
  const normalized = {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    sort: params.sort || "createdAt_desc",
  };
  for (const key of ["status", "paymentStatus", "from", "to", "search", "doctor", "patient"]) {
    const value = params[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      normalized[key] = typeof value === "string" ? value.trim() : value;
    }
  }
  return normalized;
}

async function fetchAdminAppointments(params) {
  const { data } = await api.get("/admin/appointments", { params });
  return data;
}

export function useAdminAppointments(params = {}, options = {}) {
  const normalized = normalizeAdminAppointmentParams(params);
  return useQuery({
    queryKey: adminAppointmentKeys.list(normalized),
    queryFn: () => fetchAdminAppointments(normalized),
    placeholderData: (previous) => previous,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}
