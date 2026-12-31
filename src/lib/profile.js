export const AVATAR_MAX_MB = 5;
export const AVATAR_MAX_BYTES = AVATAR_MAX_MB * 1024 * 1024;
export const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp";
export const AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const AVATAR_TYPES_LABEL = "JPEG, PNG, or WebP";

// Client-side pre-check before uploading the raw image body. The backend
// additionally validates the declared Content-Type against the file's magic
// bytes and enforces the same 5 MB limit.
export function validateAvatarFile(file) {
  if (!file) {
    return "Choose an image to upload.";
  }
  const type = typeof file.type === "string" ? file.type.toLowerCase() : "";
  if (!AVATAR_MIME_TYPES.includes(type)) {
    return `Unsupported image type. Use ${AVATAR_TYPES_LABEL}.`;
  }
  if (file.size <= 0) {
    return "The selected image is empty.";
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return `Image must be ${AVATAR_MAX_MB} MB or smaller.`;
  }
  return null;
}
