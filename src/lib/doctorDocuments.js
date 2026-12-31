// Client helpers for private doctor verification documents (license and
// certificate). Mirrors the backend rules in primedoc-server
// (src/validators/doctorDocument.js): PDF, JPEG, or PNG only, non-empty,
// max 5 MB. Files are uploaded as raw bytes with the matching Content-Type
// (never FormData) and are only ever fetched through the authenticated
// Axios client as Blobs - the backend never returns public document URLs.

export const DOCTOR_DOCUMENT_MAX_MB = 5;
export const DOCTOR_DOCUMENT_MAX_BYTES = DOCTOR_DOCUMENT_MAX_MB * 1024 * 1024;
export const DOCTOR_DOCUMENT_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
export const DOCTOR_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];
export const DOCTOR_DOCUMENT_TYPES_LABEL = "PDF, JPEG, or PNG";
export const DOCTOR_DOCUMENT_KINDS = ["license", "certificate"];

const DOCUMENT_TYPE_LABELS = {
  "application/pdf": "PDF",
  "image/jpeg": "JPEG",
  "image/png": "PNG",
};

const DOCUMENT_KIND_LABELS = {
  license: "License",
  certificate: "Certificate",
};

// Client-side pre-check before uploading the raw file body. The backend
// additionally sniffs magic bytes, requires them to match the declared
// Content-Type, and enforces the same 5 MB limit.
export function validateDoctorDocumentFile(file) {
  if (!file) {
    return "Choose a document to upload.";
  }
  const type = typeof file.type === "string" ? file.type.toLowerCase() : "";
  if (!DOCTOR_DOCUMENT_MIME_TYPES.includes(type)) {
    return `Unsupported file type. Use ${DOCTOR_DOCUMENT_TYPES_LABEL}.`;
  }
  if (file.size <= 0) {
    return "The selected file is empty.";
  }
  if (file.size > DOCTOR_DOCUMENT_MAX_BYTES) {
    return `File must be ${DOCTOR_DOCUMENT_MAX_MB} MB or smaller.`;
  }
  return null;
}

export function formatDocumentKind(kind) {
  return DOCUMENT_KIND_LABELS[kind] || "Document";
}

export function formatDocumentType(contentType) {
  if (!contentType) return "Unknown";
  return DOCUMENT_TYPE_LABELS[String(contentType).toLowerCase()] || String(contentType);
}

export function formatDocumentSize(bytes) {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) {
    return "Unknown size";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${Number(kb.toFixed(kb >= 10 ? 0 : 1))} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${Number(mb.toFixed(1))} MB`;
}

export function formatDocumentUploadedAt(value) {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getServerMessage(error) {
  const message = error?.response?.data?.message;
  return typeof message === "string" && message.trim() ? message.trim() : null;
}

// Turns operator document API failures (including Blob error bodies from
// downloads, which the hook normalises) into short, understandable messages.
export function getDoctorDocumentErrorMessage(
  error,
  fallback = "Something went wrong with this document. Please try again.",
) {
  const status = error?.response?.status ?? error?.status;
  switch (status) {
    case 400:
      return (
        getServerMessage(error) ||
        "That file could not be accepted. Make sure it is a valid PDF, JPEG, or PNG and that its contents match the file type."
      );
    case 403:
      return "You do not have permission to manage these documents. Only the owning doctor can change them.";
    case 404:
      return "Document not found. It may have been removed already.";
    case 409:
      return "Documents can only be changed while your profile is pending or rejected. Verified or suspended profiles cannot change documents.";
    case 413:
      return "The file is too large. Documents must be 5 MB or smaller.";
    case 415:
      return "Unsupported file type. Only PDF, JPEG, and PNG documents can be uploaded.";
    case 429:
      return "Too many upload attempts. Please wait a few minutes before trying again.";
    default:
      return getServerMessage(error) || fallback;
  }
}

function sanitizeFilename(filename, fallback) {
  const cleaned = Array.from(String(filename || ""))
    .filter((char) => char.codePointAt(0) >= 32 && !/[\\/:*?"<>|]/.test(char))
    .join("")
    .trim();
  return cleaned || fallback;
}

// Hands a downloaded Blob to the browser via a short-lived object URL and an
// anchor click. The object URL is revoked right after the download starts.
export function triggerBlobDownload(blob, filename, fallback = "document") {
  if (typeof document === "undefined") return;
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = sanitizeFilename(filename, fallback);
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
