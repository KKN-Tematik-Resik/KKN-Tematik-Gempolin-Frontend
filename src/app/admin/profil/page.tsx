import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { requireUser } from "@/lib/auth/dal";
import { toPersonalInfo } from "@/lib/profil-service";
import type { Metadata } from "next";
import ProfilClient from "./components/profil-client";

export const metadata: Metadata = {
  title: "Profil & Keamanan Admin | Gempolin Kelurahan Gempolsari",
  description:
    "Profil, ganti kata sandi, dan pengelolaan sesi perangkat akun Admin Kelurahan Gempolsari",
};

export default async function ProfilAdminPage() {
  // getCurrentUser di-cache per request: layout sudah memanggilnya, jadi tanpa request tambahan.
  const { user } = await requireUser("admin");
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Profil & Keamanan Admin" />
      <ProfilClient
        initialData={{ account: toPersonalInfo(user), sessions: [], sessionTimeoutMinutes: 30 }}
        canManageSecurity={false}
      />
    </div>
  );
}
