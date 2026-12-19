import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    // Untuk Server Action: cookie tiruan berisi token "tok"; redirect memakai implementasi asli Next.
    if (specifier === "next/headers") {
      const stub = 'export const cookies = async () => ({ get: () => ({ value: "tok" }) });';
      return { url: `data:text/javascript,${encodeURIComponent(stub)}`, shortCircuit: true };
    }
    if (specifier === "next/navigation") return nextResolve("next/navigation.js", context);
    if (specifier === "./components/schema") return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
});

const svc = await import("./profil-service.ts");
const { changePasswordSchema } = await import("@/app/admin/profil/components/schema");

const pw = {
  current_password: "LamaSekali1",
  new_password: "BaruSekali2",
  new_password_confirmation: "BaruSekali2",
  revoke_other_sessions: true,
};
const pathsOf = (r) => r.error.issues.map((i) => i.path[0]);

test("konfirmasi beda masuk ke new_password_confirmation", () => {
  const r = changePasswordSchema.safeParse({ ...pw, new_password_confirmation: "Berbeda123" });
  assert.deepEqual(pathsOf(r), ["new_password_confirmation"]);
});

test("sandi baru sama dengan sandi lama masuk ke new_password", () => {
  const r = changePasswordSchema.safeParse({
    ...pw,
    new_password: "LamaSekali1",
    new_password_confirmation: "LamaSekali1",
  });
  assert.deepEqual(pathsOf(r), ["new_password"]);
});

test("aturan sandi tetap: huruf kapital dan angka", () => {
  const r = changePasswordSchema.safeParse({ ...pw, new_password: "barusekali", new_password_confirmation: "barusekali" });
  assert.ok(pathsOf(r).includes("new_password"));
});

const session = (over) => ({
  id: 7,
  device_name: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  is_current_device: false,
  logged_in_at: "2026-12-09T18:03:55+00:00",
  last_used_at: null,
  expires_at: null,
  ...over,
});

test("toDeviceSession mengenali ponsel", () => {
  const d = svc.toDeviceSession(session({ device_name: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", is_current_device: true }));
  assert.equal(d.deviceType, "mobile");
  assert.equal(d.isCurrent, true);
  assert.equal(d.id, "7");
});

test("toDeviceSession mengenali tablet dan desktop", () => {
  assert.equal(svc.toDeviceSession(session({ device_name: "Mozilla/5.0 (iPad; CPU OS 18_0)" })).deviceType, "tablet");
  assert.equal(svc.toDeviceSession(session({})).deviceType, "desktop");
});

test("toPersonalInfo memberi label peran", () => {
  const base = { id: 1, name: "Super", username: "super", email: null, role: "superadmin", is_active: true };
  const p = svc.toPersonalInfo(base);
  assert.equal(p.roleLabel, "Superadmin");
  assert.equal(p.role, "superadmin");
  assert.equal(p.email, "");
  assert.equal(p.location, "Kelurahan Gempolsari");
  assert.equal(svc.toPersonalInfo({ ...base, role: "admin" }).roleLabel, "Admin Kelurahan");
});

test("countOtherSessions menghitung selain perangkat ini", () => {
  const list = [session({ is_current_device: true }), session({ id: 8 }), session({ id: 9 })].map(svc.toDeviceSession);
  assert.equal(svc.countOtherSessions(list), 2);
});

test("waktu sesi diformat WIB (18:03 UTC = 10 Des WIB), null jadi tanda strip", () => {
  const d = svc.toDeviceSession(session({}));
  assert.ok(d.loginAtWib.startsWith("10 Des 2026"));
  assert.ok(d.loginAtWib.endsWith(" WIB"));
  assert.equal(d.lastActiveWib, "—");
});

const api = await import("./profil-api.ts");

const adminSessionsJson = (over) => ({
  success: true,
  message: "ok",
  data: {
    sessions: [
      {
        id: 12,
        device_label: "Chrome di Android",
        created_at: "2026-12-09T18:03:55+00:00",
        last_used_at: null,
        expires_at: null,
        current: true,
        ...over,
      },
    ],
  },
  meta: { idle_timeout_minutes: 45 },
});

/** Jalankan fn dengan fetch tiruan; kembalikan hasilnya beserta request yang terkirim. */
async function withFetch(json, fn, status = 200) {
  const original = { fetch: globalThis.fetch, base: process.env.API_BASE_URL };
  const calls = [];
  process.env.API_BASE_URL = "https://api.test/api";
  globalThis.fetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body), auth: init.headers.Authorization });
    return new Response(JSON.stringify(json), { status });
  };
  try {
    return { result: await fn(), calls };
  } finally {
    globalThis.fetch = original.fetch;
    if (original.base === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = original.base;
  }
}

test("admin/profile: email null diterima, nama & email menimpa data sesi login", async () => {
  const { result, calls } = await withFetch(
    { success: true, message: "ok", data: { id: 3, name: "Admin Baru", email: null } },
    () => api.getAdminProfile("tok"),
  );
  assert.deepEqual(calls[0], { url: "https://api.test/api/v1/admin/profile", method: "GET", body: undefined, auth: "Bearer tok" });
  const user = { id: 3, name: "Lama", username: "admin", email: "lama@contoh.id", role: "admin", is_active: true };
  const p = svc.toPersonalInfo({ ...user, ...result });
  assert.equal(p.fullName, "Admin Baru");
  assert.equal(p.email, "");
  assert.equal(p.username, "admin");
  assert.equal(p.roleLabel, "Admin Kelurahan");
});

test("admin/profile/sessions dipetakan ke DeviceSession dan batas waktu diam", async () => {
  const { result } = await withFetch(adminSessionsJson(), () => api.getAdminSessions("tok"));
  assert.equal(result.idleTimeoutMinutes, 45);
  const d = svc.toAdminDeviceSession(result.sessions[0]);
  assert.equal(d.id, "12");
  assert.equal(d.deviceName, "Chrome di Android");
  assert.equal(d.deviceType, "mobile");
  assert.equal(d.isCurrent, true);
  assert.ok(d.loginAtWib.startsWith("10 Des 2026"));
  assert.equal(d.lastActiveWib, "—");
});

test("admin/profile/sessions: label perangkat null diberi nama umum, bentuk salah ditolak", () => {
  const { sessions } = api.adminSessionsResponseSchema.parse(adminSessionsJson({ device_label: null })).data;
  assert.equal(svc.toAdminDeviceSession(sessions[0]).deviceName, "Perangkat tidak dikenal");
  assert.equal(api.adminSessionsResponseSchema.safeParse(adminSessionsJson({ current: "ya" })).success, false);
  assert.equal(api.adminSessionsResponseSchema.safeParse({ ...adminSessionsJson(), meta: {} }).success, false);
  assert.equal(api.adminProfileResponseSchema.safeParse({ data: { id: 3, name: "A" } }).success, false);
});

test("ganti sandi admin memakai end_other_sessions, bukan revoke_other_sessions", async () => {
  const { result, calls } = await withFetch(
    { success: true, message: "ok", data: { other_sessions_terminated: true } },
    () => api.putAdminPassword(pw, "tok"),
  );
  assert.equal(result.other_sessions_terminated, true);
  assert.equal(calls[0].url, "https://api.test/api/v1/admin/profile/password");
  assert.equal(calls[0].method, "PUT");
  assert.deepEqual(calls[0].body, {
    current_password: "LamaSekali1",
    new_password: "BaruSekali2",
    new_password_confirmation: "BaruSekali2",
    end_other_sessions: true,
  });
});

const { changeAdminPassword } = await import("@/app/admin/profil/actions");

test("ganti sandi admin: 401 dialihkan ke login, bukan dikembalikan sebagai ActionResult", async () => {
  const json = { success: false, message: "SQLSTATE: current password rejected" };
  await assert.rejects(
    withFetch(json, () => changeAdminPassword(pw), 401),
    (error) => error.digest?.startsWith("NEXT_REDIRECT;") && error.digest.includes(";/login?expired=1;"),
  );
});

test("ganti sandi admin: 422 memakai pesan lokal, teks backend tidak bocor (NFR-22)", async () => {
  const json = {
    success: false,
    message: "SQLSTATE: raw backend",
    errors: { current_password: ["raw backend"], internal_column: ["raw backend"] },
  };
  const { result, calls } = await withFetch(json, () => changeAdminPassword(pw), 422);
  assert.equal(calls[0].auth, "Bearer tok");
  assert.deepEqual(result, {
    ok: false,
    message: "Data yang dikirim belum sesuai. Periksa kembali isian Anda.",
    fieldErrors: { current_password: "Kata sandi saat ini tidak sesuai." },
  });
});
