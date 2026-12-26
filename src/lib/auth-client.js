"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

// Better Auth client for the Express-hosted auth server.
// baseURL is the backend origin; the client appends /api/auth.
// Session persistence is the httpOnly cookie set by the server — no
// tokens are ever stored in localStorage/sessionStorage by this app.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  plugins: [jwtClient()],
  fetchOptions: {
    credentials: "include",
  },
});
