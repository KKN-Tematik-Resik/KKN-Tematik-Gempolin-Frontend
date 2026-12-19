import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { requireUser, withAuthRedirect } from "@/lib/auth/dal";
import { getAdminProfile, getAdminSessions } from "@/lib/profil-api";
import { toAdminDeviceSession, toPersonalInfo } from "@/lib/profil-service";
import type { Metadata } from "next";
import { changeAdminPassword } from "./actions";
import ProfilClient from "./components/profil-client";

export const metadata: Metadata = {
  title: "Profil & Keamanan Admin | Gempolin Kelurahan Gempolsari",
  description:
    "Profil, ganti kata sandi, dan pengelolaan sesi perangkat akun Admin Kelurahan Gempolsari",
};

export default async function ProfilAdminPage() {
  // Peran diperiksa dulu (getCurrentUser di-cache oleh layout) agar superadmin dialihkan, bukan mendapat galat 403.
  const { user, token } = await requireUser("admin");
  const [profile, { sessions, idleTimeoutMinutes }] = await withAuthRedirect(
    Promise.all([getAdminProfile(token), getAdminSessions(token)]),
  );
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Profil & Keamanan Admin" />
      <ProfilClient
        initialData={{
          // Endpoint profil hanya berisi nama & email; username dan peran tetap dari /auth/me.
          account: toPersonalInfo({ ...user, ...profile }),
          sessions: sessions.map(toAdminDeviceSession),
          sessionTimeoutMinutes: idleTimeoutMinutes,
        }}
        changePasswordAction={changeAdminPassword}
        canManageSessions={false}
      />
    </div>
  );
}
