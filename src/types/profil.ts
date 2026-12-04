/**
 * Kontrak tipe data Profil & Keamanan Akun V3 (A-08 / FS-02 & FS-09).
 * BR-02: dua peran internal (Admin Kelurahan & Superadmin).
 * BR-12: username bersifat unik dan tidak dapat diubah.
 */

export type AccountRole = "admin" | "superadmin";

export type SessionDeviceType = "desktop" | "mobile" | "tablet";

export interface PersonalInfo {
  fullName: string;
  /** BR-12: Nama pengguna unik, tidak dapat diubah oleh pengguna. */
  username: string;
  role: AccountRole;
  roleLabel: string;
  location: string;
  bio: string;
  email: string;
  phone: string;
}

export interface AddressInfo {
  country: string;
  cityState: string;
  postalCode: string;
  streetAddress: string;
}

export interface DeviceSession {
  id: string;
  deviceName: string;
  deviceType: SessionDeviceType;
  browser: string;
  location: string;
  loginAtWib: string;
  lastActiveWib: string;
  isCurrent: boolean;
}

export interface ProfilDataset {
  account: PersonalInfo;
  address?: AddressInfo;
  sessions: DeviceSession[];
  /** FS-02 (Draf): batas ketidakaktifan sesi dalam menit (30 menit). */
  sessionTimeoutMinutes: number;
}
