import ProfilClient from "@/app/admin/profil/components/profil-client";
import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { requireUser, withAuthRedirect } from "@/lib/auth/dal";
import { toDeviceSession, toPersonalInfo } from "@/lib/profil-service";
import { changeSuperadminPassword } from "@/lib/superadmin/actions";
import { getSessions } from "@/lib/superadmin/api";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profil & Keamanan Superadmin | Gempolin Kelurahan Gempolsari",
  description:
    "Pengelolaan kata sandi sendiri dan sesi perangkat akun Superadmin Gempolin",
};

export default async function SuperAdminProfilPage() {
  // requireUser memakai getCurrentUser yang sudah di-cache oleh layout, jadi getSessions tidak menunggu /auth/me.
  const { user, token } = await requireUser("superadmin");
  const sessions = await withAuthRedirect(getSessions(token));
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Profil & Keamanan Superadmin" />
      <ProfilClient
        initialData={{
          account: toPersonalInfo(user),
          sessions: sessions.map(toDeviceSession),
          sessionTimeoutMinutes: 30,
        }}
        changePasswordAction={changeSuperadminPassword}
        canManageSessions
      />
    </div>
  );
}
