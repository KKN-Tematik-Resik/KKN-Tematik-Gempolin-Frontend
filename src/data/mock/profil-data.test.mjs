import test from "node:test";
import assert from "node:assert/strict";
import {
  adminProfilMockData,
  applyPasswordChangeSessions,
  countOtherSessions,
  revokeOtherSessions,
  revokeSessionById,
  superAdminProfilMockData,
} from "./profil-data.ts";
import { changePasswordSchema } from "../../app/admin/profil/components/schema.ts";

test("preset Admin Kelurahan dan Superadmin memenuhi BR-02, BR-12, dan timeout 30 menit (FS-02)", () => {
  assert.equal(adminProfilMockData.account.role, "admin");
  assert.equal(adminProfilMockData.account.username, "admin.gempolsari");
  assert.equal(adminProfilMockData.sessionTimeoutMinutes, 30);
  assert.ok(adminProfilMockData.address, "Admin Kelurahan memiliki alamat kantor");
  assert.equal(
    adminProfilMockData.sessions.filter((s) => s.isCurrent).length,
    1,
  );
  assert.ok(countOtherSessions(adminProfilMockData.sessions) >= 1);

  assert.equal(superAdminProfilMockData.account.role, "superadmin");
  assert.equal(
    superAdminProfilMockData.account.username,
    "superadmin.gempolsari",
  );
  assert.equal(superAdminProfilMockData.sessionTimeoutMinutes, 30);
  assert.equal(superAdminProfilMockData.address, undefined);
  assert.equal(
    superAdminProfilMockData.sessions.filter((s) => s.isCurrent).length,
    1,
  );
  assert.ok(countOtherSessions(superAdminProfilMockData.sessions) >= 1);
});

test("revokeSessionById mengakhiri sesi perangkat lain dan melindungi sesi perangkat saat ini", () => {
  const sessions = adminProfilMockData.sessions;
  const currentSession = sessions.find((s) => s.isCurrent);
  const otherSession = sessions.find((s) => !s.isCurrent);
  assert.ok(currentSession);
  assert.ok(otherSession);

  // Mencoba mencabut sesi saat ini -> harus ditolak (tetap utuh)
  const blocked = revokeSessionById(sessions, currentSession.id);
  assert.equal(blocked.revoked, false);
  assert.equal(blocked.remaining.length, sessions.length);

  // Mencabut sesi perangkat lain -> berhasil dihapus
  const removed = revokeSessionById(sessions, otherSession.id);
  assert.equal(removed.revoked, true);
  assert.equal(removed.remaining.length, sessions.length - 1);
  assert.equal(
    removed.remaining.some((s) => s.id === otherSession.id),
    false,
  );

  // ID tidak ditemukan -> tidak mengubah daftar
  const missing = revokeSessionById(sessions, "sess-unknown");
  assert.equal(missing.revoked, false);
  assert.equal(missing.remaining.length, sessions.length);
});

test("revokeOtherSessions mempertahankan hanya perangkat saat ini dan menghitung jumlah yang dicabut", () => {
  const expectedRevoked = countOtherSessions(adminProfilMockData.sessions);
  const firstPass = revokeOtherSessions(adminProfilMockData.sessions);

  assert.equal(firstPass.revokedCount, expectedRevoked);
  assert.equal(firstPass.remaining.length, 1);
  assert.equal(firstPass.remaining[0].isCurrent, true);

  // Idempoten jika dijalankan ulang
  const secondPass = revokeOtherSessions(firstPass.remaining);
  assert.equal(secondPass.revokedCount, 0);
  assert.equal(secondPass.remaining.length, 1);
});

test("changePasswordSchema memvalidasi syarat kata sandi dan opsi revokeOtherSessions", () => {
  const valid = changePasswordSchema.safeParse({
    currentPassword: "OldPassword1",
    newPassword: "NewPassword2",
    confirmPassword: "NewPassword2",
    revokeOtherSessions: true,
  });
  assert.equal(valid.success, true);

  const samePassword = changePasswordSchema.safeParse({
    currentPassword: "SamePassword1",
    newPassword: "SamePassword1",
    confirmPassword: "SamePassword1",
    revokeOtherSessions: false,
  });
  assert.equal(samePassword.success, false);

  const weakPassword = changePasswordSchema.safeParse({
    currentPassword: "OldPassword1",
    newPassword: "weakpassword",
    confirmPassword: "weakpassword",
    revokeOtherSessions: true,
  });
  assert.equal(weakPassword.success, false);

  const mismatch = changePasswordSchema.safeParse({
    currentPassword: "OldPassword1",
    newPassword: "NewPassword2",
    confirmPassword: "DifferentPassword2",
    revokeOtherSessions: true,
  });
  assert.equal(mismatch.success, false);
});

test("applyPasswordChangeSessions membaca daftar sesi mutakhir setelah sesi lain dicabut", () => {
  // Simulasi: awal ada 3 sesi (1 current + 2 lain), lalu 1 sesi lain dicabut sebelum submit selesai
  const afterSingleRevoke = revokeSessionById(
    adminProfilMockData.sessions,
    "sess-adm-02",
  );
  assert.equal(afterSingleRevoke.remaining.length, 2);

  // Jika shouldRevokeOthers=false, daftar sesi mutakhir tetap utuh (revokedCount=0)
  const kept = applyPasswordChangeSessions(afterSingleRevoke.remaining, false);
  assert.equal(kept.revokedCount, 0);
  assert.equal(kept.remaining.length, 2);

  // Jika shouldRevokeOthers=true, hanya 1 sesi lain tersisa yang dicabut (bukan 2 dari snapshot lama)
  const revoked = applyPasswordChangeSessions(
    afterSingleRevoke.remaining,
    true,
  );
  assert.equal(revoked.revokedCount, 1);
  assert.equal(revoked.remaining.length, 1);
  assert.equal(revoked.remaining[0].isCurrent, true);
});
