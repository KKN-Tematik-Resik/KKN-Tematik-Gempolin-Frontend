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

const s = await import("./schemas.ts");
const base = {
  name: "Budi Santoso",
  username: "budi",
  email: "budi@contoh.id",
  password: "rahasia123",
  password_confirmation: "rahasia123",
  is_active: true,
};
const messageAt = (r, field) => r.error.issues.find((i) => i.path[0] === field)?.message;

test("username kurang dari 3 karakter ditolak", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, username: "ab" });
  assert.equal(messageAt(r, "username"), "Username minimal 3 karakter");
});

test("email kosong menjadi null", () => {
  const r = s.adminCreateSchema.parse({ ...base, email: "" });
  assert.equal(r.email, null);
});

test("email tidak valid ditolak dengan pesan ramah", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, email: "bukan-email" });
  assert.equal(messageAt(r, "email"), "Format email tidak valid");
});

test("konfirmasi kata sandi beda masuk ke path password_confirmation", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, password_confirmation: "lain12345" });
  assert.equal(messageAt(r, "password_confirmation"), "Konfirmasi kata sandi tidak cocok");
});

test("kata sandi kurang dari 8 karakter ditolak", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, password: "pendek", password_confirmation: "pendek" });
  assert.equal(messageAt(r, "password"), "Kata sandi minimal 8 karakter");
});

test("update: password kosong lolos dan menjadi null", () => {
  const r = s.adminUpdateSchema.parse({ ...base, password: "", password_confirmation: "" });
  assert.equal(r.password, null);
  assert.equal(r.password_confirmation, null);
});

test("update: password terisi tetap divalidasi", () => {
  const r = s.adminUpdateSchema.safeParse({ ...base, password: "pendek", password_confirmation: "pendek" });
  assert.equal(messageAt(r, "password"), "Kata sandi minimal 8 karakter");
});

test("update: username dibuang dari output (BR-12)", () => {
  const r = s.adminUpdateSchema.parse({ ...base, password: "", password_confirmation: "" });
  assert.equal("username" in r, false);
});

test("admin list response membuang field tak dikenal", () => {
  const r = s.adminListResponseSchema.parse({
    success: true,
    message: "Daftar akun admin berhasil diperoleh.",
    data: {
      admins: [
        {
          id: 2,
          name: "Admin",
          username: "admin",
          email: null,
          role: "admin",
          is_active: true,
          created_at: "2026-12-01T00:00:00Z",
          updated_at: null,
          password_hash: "x",
        },
      ],
    },
  });
  assert.equal(r.data.admins[0].username, "admin");
  assert.equal("password_hash" in r.data.admins[0], false);
});

test("admin: kelurahan & last_login_at opsional, terbaca bila backend mengirimnya", () => {
  const base = {
    id: 2,
    name: "Admin",
    username: "admin",
    email: null,
    role: "admin",
    is_active: true,
    created_at: null,
    updated_at: null,
  };
  const tanpa = s.adminSchema.parse(base);
  assert.equal(tanpa.kelurahan, undefined);
  assert.equal(tanpa.last_login_at, undefined);
  const dengan = s.adminSchema.parse({ ...base, kelurahan: "Gempolsari", last_login_at: "2026-12-10T03:00:00Z" });
  assert.equal(dengan.kelurahan, "Gempolsari");
  assert.equal(dengan.last_login_at, "2026-12-10T03:00:00Z");
});
