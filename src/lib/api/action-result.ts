import { ApiError, getApiErrorMessage } from "@/lib/api/client";

export type ActionFailure = {
  ok: false;
  message: string;
  fieldErrors?: Record<string, string>;
  code?: string;
};

export type ActionResult<T = undefined> = { ok: true; message: string; data: T } | ActionFailure;

/**
 * Ubah galat apa pun menjadi hasil Server Action yang aman ditampilkan.
 * Teks dari backend tidak pernah diteruskan: pesan field diambil dari `fieldMessages` milik form.
 */
export function toActionError(
  error: unknown,
  fieldMessages: Record<string, string> = {},
): ActionFailure {
  const message = getApiErrorMessage(error);
  if (!(error instanceof ApiError) || error.status !== 422) return { ok: false, message };

  const fieldErrors: Record<string, string> = {};
  for (const field of Object.keys(error.fieldErrors)) {
    // Laravel melaporkan kesalahan berkas per indeks, misalnya gallery_images.0.
    const key = Object.hasOwn(fieldMessages, field) ? field : field.replace(/\.\d+$/, "");
    if (Object.hasOwn(fieldMessages, key)) fieldErrors[key] = fieldMessages[key];
  }
  return Object.keys(fieldErrors).length > 0
    ? { ok: false, message, fieldErrors }
    : { ok: false, message };
}
