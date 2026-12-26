"use client";

import { useSyncExternalStore } from "react";

// The year resolves on the client after hydration, so static prerendering
// never reads the clock. The server snapshot is only a pre-hydration
// placeholder.
function subscribe() {
  return () => {};
}

function getCurrentYear() {
  return String(new Date().getFullYear());
}

function getServerYear() {
  return "2026";
}

export default function CopyrightYear() {
  const year = useSyncExternalStore(subscribe, getCurrentYear, getServerYear);
  return <>{year}</>;
}
