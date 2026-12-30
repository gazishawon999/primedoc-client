"use client";

import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";

// AI Health Assistant mutation (Phase 7B). Sends one symptom message to
// the patient-only backend endpoint; nothing about the conversation is
// cached in query keys or persisted anywhere — the transcript lives in
// component state only. No automatic retries: a retry would re-send the
// message (and re-spend provider quota) without the user asking.

async function askHealthAssistant(message) {
  const { data } = await api.post("/ai/health-assistant", { message });
  return data;
}

export function useAiHealthAssistant() {
  return useMutation({
    mutationFn: askHealthAssistant,
    retry: false,
  });
}
