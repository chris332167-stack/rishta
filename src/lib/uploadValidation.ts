const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const validateImageFile = (file: File) => {
  if (!allowedImageTypes.has(file.type)) return "Choose a JPEG, PNG, or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 10 MB or smaller.";
  return "";
};
export const sanitizeSingleLine = (value: string, maxLength: number) => value.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, maxLength);
