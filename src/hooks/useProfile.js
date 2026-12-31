"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

// Authenticated user's own profile (JWT interceptor applies). Ownership is
// always derived by the backend from the verified token — no user id is sent.
export const profileKeys = {
  me: ["profile", "me"],
};

function noRetryOnClientError(failureCount, error) {
  const status = error?.response?.status;
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return false;
  }
  return failureCount < 2;
}

async function fetchProfile() {
  const { data } = await api.get("/profile/me");
  return data;
}

async function updateProfile(payload) {
  const { data } = await api.patch("/profile/me", payload);
  return data;
}

// Avatar uploads send the raw File as the request body (NOT FormData) with
// the matching image Content-Type. The backend sniffs the file signature and
// uploads to ImgBB server-side.
async function uploadAvatar(file) {
  const { data } = await api.post("/profile/me/avatar", file, {
    headers: { "Content-Type": file.type },
  });
  return data;
}

export function useProfile(options = {}) {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: fetchProfile,
    enabled: options.enabled !== false,
    retry: noRetryOnClientError,
  });
}

function useProfileMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (payload) => {
      if (payload?.data) {
        queryClient.setQueryData(profileKeys.me, payload);
      } else {
        queryClient.invalidateQueries({ queryKey: profileKeys.me });
      }
    },
  });
}

export function useUpdateProfile() {
  return useProfileMutation(updateProfile);
}

export function useUploadAvatar() {
  return useProfileMutation(uploadAvatar);
}
