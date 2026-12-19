// User & sesi API → bentuk tampilan Profil & Keamanan (A-08). Murni, diuji dengan node --test.
import type { SessionUser } from "@/lib/auth/schemas";
import type { AdminSession } from "@/lib/profil-api";
import type { Session } from "@/lib/superadmin/api";
import type { AccountRole, DeviceSession, PersonalInfo, SessionDeviceType } from "@/types/profil";
import { formatWibTimestamp } from "@/utils/formatters";

export function toPersonalInfo(user: SessionUser): PersonalInfo {
  const role: AccountRole = user.role === "superadmin" ? "superadmin" : "admin";
  return {
    fullName: user.name,
    username: user.username,
    role,
    roleLabel: role === "superadmin" ? "Superadmin" : "Admin Kelurahan",
    location: "Kelurahan Gempolsari",
    bio: "",
    email: user.email ?? "",
    phone: "",
  };
}

function deviceTypeOf(deviceName: string): SessionDeviceType {
  if (/iPad|Tablet/i.test(deviceName)) return "tablet";
  if (/Mobile|Android|iPhone/i.test(deviceName)) return "mobile";
  return "desktop";
}

export function toDeviceSession(s: Session): DeviceSession {
  return {
    id: String(s.id),
    deviceName: s.device_name,
    deviceType: deviceTypeOf(s.device_name),
    browser: "",
    location: "",
    loginAtWib: formatWibTimestamp(s.logged_in_at),
    lastActiveWib: formatWibTimestamp(s.last_used_at),
    isCurrent: s.is_current_device,
  };
}

export function toAdminDeviceSession(s: AdminSession): DeviceSession {
  const deviceName = s.device_label ?? "Perangkat tidak dikenal";
  return {
    id: String(s.id),
    deviceName,
    deviceType: deviceTypeOf(deviceName),
    browser: "",
    location: "",
    loginAtWib: formatWibTimestamp(s.created_at),
    lastActiveWib: formatWibTimestamp(s.last_used_at),
    isCurrent: s.current,
  };
}

/**
 * Menghitung jumlah sesi aktif di perangkat lain selain perangkat saat ini.
 */
export function countOtherSessions(sessions: DeviceSession[]): number {
  return sessions.filter((session) => !session.isCurrent).length;
}
