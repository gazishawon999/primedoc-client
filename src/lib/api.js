"use client";

import axios from "axios";
import { authClient } from "./auth-client";

// Axios instance for JWT-protected Express APIs.
// The Better Auth session cookie authenticates the browser; this client
// additionally attaches a short-lived Bearer JWT (15 min) obtained from
// GET /api/auth/token. JWTs live only in memory (module scope) — never in
// web storage — and are refreshed one request ahead of expiry / on a 401.

// NEXT_PUBLIC_API_URL is the backend ORIGIN (the Better Auth client in
// auth-client.js appends /api/auth itself). Axios hooks call paths
// without the /api prefix, so normalize the base to end in /api here.
const apiOrigin = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
const apiBaseURL = apiOrigin && !apiOrigin.endsWith("/api") ? `${apiOrigin}/api` : apiOrigin;

const api = axios.create({
  baseURL: apiBaseURL,
  withCredentials: true,
});

let cachedToken = null;
let cachedExpiresAtMs = 0;
let tokenRequest = null;

function decodeExpiryMs(token) {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const parsed = JSON.parse(atob(base64));
    return typeof parsed.exp === "number" ? parsed.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export async function getAccessToken({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedToken && cachedExpiresAtMs > now + 30000) {
    return cachedToken;
  }
  if (tokenRequest && !forceRefresh) {
    return tokenRequest;
  }

  tokenRequest = (async () => {
    const { data, error } = await authClient.token();
    if (error || !data?.token) {
      cachedToken = null;
      cachedExpiresAtMs = 0;
      throw error || new Error("Unable to obtain an access token");
    }
    cachedToken = data.token;
    cachedExpiresAtMs = decodeExpiryMs(data.token);
    return cachedToken;
  })().finally(() => {
    tokenRequest = null;
  });

  return tokenRequest;
}

api.interceptors.request.use(async (config) => {
  // Public catalog requests pass { skipAuth: true } so no JWT is fetched.
  if (config.skipAuth) {
    return config;
  }
  if (config.headers?.Authorization) {
    return config;
  }
  try {
    const token = await getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Proceed without a token; the backend's 401 is handled by the
    // response interceptor / callers.
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const status = error?.response?.status;

    const isAuthRequest = String(config?.url || "").includes("/api/auth/");
    if (status === 401 && config && !config._retry && !config.skipAuth && !isAuthRequest) {
      config._retry = true;
      try {
        const token = await getAccessToken({ forceRefresh: true });
        if (token) {
          config.headers = config.headers || {};
          config.headers.Authorization = `Bearer ${token}`;
          return api(config);
        }
      } catch {
        // Refresh failed — surface the original 401 to the caller.
      }
    }

    return Promise.reject(error);
  },
);

export default api;
