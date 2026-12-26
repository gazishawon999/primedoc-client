const DEFAULT_CALLBACK = "/dashboard/patient";

// Only same-site paths (or absolute URLs on our own app origin) are
// honored as post-auth destinations; everything else falls back.
export function getSafeCallbackUrl(raw, fallback = DEFAULT_CALLBACK) {
  if (typeof raw !== "string") {
    return fallback;
  }

  const value = raw.trim();
  if (!value) {
    return fallback;
  }

  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\") &&
    !/[\s\\]/.test(value)
  ) {
    return value;
  }

  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (appUrl) {
      const url = new URL(value);
      if (url.origin === new URL(appUrl).origin) {
        return `${url.pathname}${url.search}${url.hash}` || fallback;
      }
    }
  } catch {
    // Not a parseable absolute URL — fall through to the default.
  }

  return fallback;
}

export function getAbsoluteCallbackUrl(raw, fallback = DEFAULT_CALLBACK) {
  const safe = getSafeCallbackUrl(raw, fallback);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
    return safe;
  }
  try {
    return new URL(safe, appUrl).href;
  } catch {
    return safe;
  }
}
