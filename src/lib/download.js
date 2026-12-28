import api from "./api";

// Authenticated text-file downloads. PrimeDoc Express APIs require the
// Bearer JWT (kept in memory by the Axios client), so downloads cannot be
// plain anchor links — fetch through the shared client as a Blob, then
// hand it to the browser via a temporary object URL + anchor. No token is
// ever copied into a URL or web storage.

const FALLBACK_FILENAME = "download.txt";
const UNSAFE_FILENAME_CHARS = new Set(["\\", "/", ":", "*", "?", '"', "<", ">", "|"]);

function sanitizeFilename(filename) {
  const cleaned = Array.from(String(filename || ""))
    .filter((char) => char.codePointAt(0) >= 32 && !UNSAFE_FILENAME_CHARS.has(char))
    .join("")
    .trim();
  return cleaned || FALLBACK_FILENAME;
}

async function toDownloadError(error) {
  const blob = error?.response?.data;
  if (blob instanceof Blob) {
    try {
      const text = await blob.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) {
        const useful = new Error(parsed.message);
        useful.status = error.response?.status;
        useful.cause = error;
        return useful;
      }
    } catch {
      // Not a JSON error body — fall through to the original error.
    }
  }
  return error;
}

export async function downloadAuthenticatedTextFile(url, filename) {
  if (typeof document === "undefined") {
    throw new Error("Downloads are only available in the browser");
  }

  let response;
  try {
    response = await api.get(url, { responseType: "blob" });
  } catch (error) {
    throw await toDownloadError(error);
  }

  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: "text/plain;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = sanitizeFilename(filename);
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    // Defer revocation briefly so the browser can start the download.
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
