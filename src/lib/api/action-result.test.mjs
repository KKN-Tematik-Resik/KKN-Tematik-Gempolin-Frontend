import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { toActionError } = await import("./action-result.ts");
const { ApiError } = await import("@/lib/api/client");

test("toActionError uses form-owned field messages", () => {
  const error = new ApiError("http", 422, "The given data was invalid.", {
    username: ["The username has already been taken."],
    foo: ["x"],
  });
  assert.deepEqual(toActionError(error, { username: "Username sudah digunakan." }), {
    ok: false,
    message: "Data yang dikirim belum sesuai. Periksa kembali isian Anda.",
    fieldErrors: { username: "Username sudah digunakan." },
  });
});

test("toActionError maps indexed upload errors to their field", () => {
  const error = new ApiError("http", 422, "", {
    "gallery_images.0": ["bad file"],
    "gallery_images.2": ["bad file"],
  });
  const messages = { gallery_images: "Gambar belum sesuai." };
  assert.deepEqual(toActionError(error, messages).fieldErrors, messages);
});

test("toActionError hides technical messages", () => {
  assert.deepEqual(toActionError(new Error("ECONNRESET")), {
    ok: false,
    message: "Terjadi kendala pada sistem. Coba lagi beberapa saat lagi.",
  });
  assert.equal(
    toActionError(new ApiError("http", 401, "Unauthenticated.")).message,
    "Sesi Anda telah berakhir. Silakan masuk kembali.",
  );
});
