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
