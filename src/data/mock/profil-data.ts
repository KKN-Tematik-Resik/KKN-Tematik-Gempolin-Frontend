import type { DeviceSession, ProfilDataset } from "@/types/profil";

export interface RevokeSingleSessionResult {
  remaining: DeviceSession[];
  revoked: boolean;
}

export interface RevokeOtherSessionsResult {
  remaining: DeviceSession[];
  revokedCount: number;
}

/**
 * Menghitung jumlah sesi aktif di perangkat lain selain perangkat saat ini.
 */
export function countOtherSessions(sessions: DeviceSession[]): number {
  return sessions.filter((session) => !session.isCurrent).length;
}

/**
 * Mengakhiri 1 sesi berdasarkan ID (FS-09: sesi diakhiri per perangkat).
 * Melindungi sesi dengan `isCurrent === true` agar tidak tercabut secara tidak sengaja.
 */
export function revokeSessionById(
  sessions: DeviceSession[],
  sessionId: string,
): RevokeSingleSessionResult {
  const target = sessions.find((session) => session.id === sessionId);
  if (!target || target.isCurrent) {
    return { remaining: sessions, revoked: false };
  }

  return {
    remaining: sessions.filter((session) => session.id !== sessionId),
    revoked: true,
  };
}

/**
 * Mengakhiri seluruh sesi pada perangkat lain sambil mempertahankan sesi saat ini.
 * Dipakai oleh tombol "Keluar dari Semua Perangkat Lain" maupun aksi ganti kata sandi (FS-09 / TBD-13).
 */
export function revokeOtherSessions(
  sessions: DeviceSession[],
): RevokeOtherSessionsResult {
  const remaining = sessions.filter((session) => session.isCurrent);
  const revokedCount = sessions.length - remaining.length;

  return { remaining, revokedCount };
}

/**
 * Menerapkan kebijakan sesi perangkat lain saat kata sandi berhasil diganti (FS-09 / TBD-13)
 * terhadap snapshot daftar sesi paling mutakhir.
 */
export function applyPasswordChangeSessions(
  currentSessions: DeviceSession[],
  shouldRevokeOthers: boolean,
): RevokeOtherSessionsResult {
  if (!shouldRevokeOthers) {
    return { remaining: currentSessions, revokedCount: 0 };
  }
  return revokeOtherSessions(currentSessions);
}

export const adminProfilMockData: ProfilDataset = {
  account: {
    fullName: "Admin Kelurahan Gempolsari",
    username: "admin.gempolsari",
    role: "admin",
    roleLabel: "Admin Kelurahan",
    location: "Gempolsari, Kota Bandung",
    bio: "Pengelola Informasi Persampahan & Artikel Kelurahan Gempolsari",
    email: "admin@gempolsari.bandung.go.id",
    phone: "(022) 601-2345",
  },
  address: {
    streetAddress: "Jl. Cijerah, Gempolsari, Kec. Bandung Kulon",
    cityState: "Kota Bandung, Jawa Barat",
    postalCode: "40215",
    country: "Indonesia",
  },
  sessionTimeoutMinutes: 30,
  sessions: [
    {
      id: "sess-adm-01",
      deviceName: "PC Kantor Kelurahan (Windows 11)",
      deviceType: "desktop",
      browser: "Chrome 131",
      location: "Bandung, Jawa Barat",
      loginAtWib: "04 Des 2026, 00:05 WIB",
      lastActiveWib: "Aktif sekarang",
      isCurrent: true,
    },
    {
      id: "sess-adm-02",
      deviceName: "Laptop Operasional Lapangan (Windows 11)",
      deviceType: "desktop",
      browser: "Edge 131",
      location: "Bandung, Jawa Barat",
      loginAtWib: "03 Des 2026, 14:20 WIB",
      lastActiveWib: "03 Des 2026, 16:45 WIB",
      isCurrent: false,
    },
    {
      id: "sess-adm-03",
      deviceName: "Ponsel Dinas Android",
      deviceType: "mobile",
      browser: "Chrome Mobile 131",
      location: "Bandung Kulon, Jawa Barat",
      loginAtWib: "02 Des 2026, 09:10 WIB",
      lastActiveWib: "03 Des 2026, 11:30 WIB",
      isCurrent: false,
    },
  ],
};

export const superAdminProfilMockData: ProfilDataset = {
  account: {
    fullName: "Superadmin Kelurahan Gempolsari",
    username: "superadmin.gempolsari",
    role: "superadmin",
    roleLabel: "Superadmin",
    location: "Gempolsari, Kota Bandung",
    bio: "Pengelola Akun Admin & Keamanan Akses Sistem Gempolin",
    email: "superadmin@gempolsari.bandung.go.id",
    phone: "(022) 601-2340",
  },
  sessionTimeoutMinutes: 30,
  sessions: [
    {
      id: "sess-sa-01",
      deviceName: "Workstation Utama (Windows 11)",
      deviceType: "desktop",
      browser: "Chrome 131",
      location: "Bandung, Jawa Barat",
      loginAtWib: "04 Des 2026, 00:10 WIB",
      lastActiveWib: "Aktif sekarang",
      isCurrent: true,
    },
    {
      id: "sess-sa-02",
      deviceName: "Tablet Pemantauan (Android)",
      deviceType: "tablet",
      browser: "Chrome Mobile 131",
      location: "Bandung, Jawa Barat",
      loginAtWib: "03 Des 2026, 08:30 WIB",
      lastActiveWib: "03 Des 2026, 15:10 WIB",
      isCurrent: false,
    },
  ],
};
