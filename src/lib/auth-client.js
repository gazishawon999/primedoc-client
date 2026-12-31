"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

// Requests go through the Next.js rewrite proxy (/api/auth/* -> Render),
// so cookies are issued on the Vercel domain (first-party) and work seamlessly.
const getBaseURL = () => {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
};

export const authClient = createAuthClient({
  baseURL: getBaseURL(),
  plugins: [jwtClient()],
  fetchOptions: {
    credentials: "include",
  },
});
