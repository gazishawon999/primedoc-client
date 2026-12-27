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
