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

// --- Own verification documents (private license / certificate) ------------
// Authenticated operator endpoints (JWT interceptor applies; no skipAuth).
// Metadata only is returned by the API - never binary data or public URLs.
// Uploads send the raw File bytes with the matching Content-Type; NEVER
// FormData. Downloads go through the Axios client as Blobs.

export const operatorDocumentKeys = {
  own: ["doctors", "my-profile", "documents"],
};

function invalidateDocumentQueries(queryClient) {
  queryClient.invalidateQueries({ queryKey: operatorDocumentKeys.own });
}

function handleDocumentWriteError(queryClient, error) {
  if (error?.response?.status === 409) {
    // The profile may have been verified/suspended while this page was open;
    // refresh both the documents and the profile status.
    invalidateDocumentQueries(queryClient);
    queryClient.invalidateQueries({ queryKey: doctorProfileKeys.own });
  }
}

async function fetchOwnDocuments() {
  const { data } = await api.get("/doctors/my-profile/documents");
  return data;
}

async function uploadOwnDocument({ kind, file }) {
  const { data } = await api.post(
    `/doctors/my-profile/documents/${kind}`,
    file,
    {
      headers: { "Content-Type": file.type },
    },
  );
  return data;
}

async function deleteOwnDocument({ kind }) {
  const { data } = await api.delete(`/doctors/my-profile/documents/${kind}`);
  return data;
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

async function downloadOwnDocument({ kind }) {
  let response;
  try {
    response = await api.get(`/doctors/my-profile/documents/${kind}`, {
      responseType: "blob",
    });
  } catch (error) {
    // With responseType "blob", JSON error bodies arrive as a Blob. Normalise
    // them so callers can map the HTTP status/message like any other error.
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
      `doctor-${kind}`,
  };
}

export function useOwnDocuments(options = {}) {
  return useQuery({
    queryKey: operatorDocumentKeys.own,
    queryFn: fetchOwnDocuments,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

export function useUploadOwnDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadOwnDocument,
    onSuccess: () => {
      invalidateDocumentQueries(queryClient);
    },
    onError: (error) => {
      handleDocumentWriteError(queryClient, error);
    },
  });
}

export function useDeleteOwnDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteOwnDocument,
    onSuccess: () => {
      invalidateDocumentQueries(queryClient);
    },
    onError: (error) => {
      handleDocumentWriteError(queryClient, error);
    },
  });
}

export function useDownloadOwnDocument() {
  return useMutation({
    mutationFn: downloadOwnDocument,
  });
}
