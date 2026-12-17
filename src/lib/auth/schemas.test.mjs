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

const { loginSchema, homePathForRole, loginErrorMessage, LOGIN_FAILED_MESSAGE, deviceName } = await import("./schemas.ts");
const { ApiError } = await import("@/lib/api/client");

test("loginSchema rejects empty fields with Indonesian messages", () => {
  const result = loginSchema.safeParse({ username: "  ", password: "" });
  assert.equal(result.success, false);
  const byPath = Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
  assert.equal(byPath.username, "Username wajib diisi");
  assert.equal(byPath.password, "Kata sandi wajib diisi");
});

test("loginSchema has no length rule that hints at credentials", () => {
  assert.equal(loginSchema.safeParse({ username: "x".repeat(200), password: "y" }).success, true);
});

test("homePathForRole", () => {
  assert.equal(homePathForRole("superadmin"), "/super-admin");
  assert.equal(homePathForRole("admin"), "/admin");
});

test("loginErrorMessage never says which field is wrong", () => {
  assert.equal(LOGIN_FAILED_MESSAGE, "Username atau kata sandi salah.");
  assert.equal(loginErrorMessage(new ApiError("http", 401, "Kata sandi salah")), LOGIN_FAILED_MESSAGE);
  assert.equal(loginErrorMessage(new ApiError("http", 403, "Akun nonaktif")), LOGIN_FAILED_MESSAGE);
  assert.equal(
    loginErrorMessage(new ApiError("http", 422, "x", { username: ["Username tidak terdaftar"] })),
    LOGIN_FAILED_MESSAGE,
  );
  assert.equal(
    loginErrorMessage(new ApiError("http", 429, "x")),
    "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  );
  assert.equal(
    loginErrorMessage(new ApiError("timeout", 0, "x")),
    "Server data sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
  );
});

test("deviceName fits backend limit of 100 characters", () => {
  assert.equal(deviceName("x".repeat(250)).length, 100); // backend menolak >100 (422) → login selalu gagal
  assert.equal(deviceName("Firefox"), "Firefox");
  assert.equal(deviceName(null), "Gempolin Web");
  assert.equal(deviceName(""), "Gempolin Web");
});
