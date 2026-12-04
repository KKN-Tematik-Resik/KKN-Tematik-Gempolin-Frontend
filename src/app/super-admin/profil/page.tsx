import ProfilClient from "@/app/admin/profil/components/profil-client";
import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { superAdminProfilMockData } from "@/data/mock/profil-data";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profil & Keamanan Superadmin | Gempolin Kelurahan Gempolsari",
  description:
    "Pengelolaan kata sandi sendiri dan sesi perangkat akun Superadmin Gempolin",
};

export default function SuperAdminProfilPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Profil & Keamanan Superadmin" />
      <ProfilClient initialData={superAdminProfilMockData} />
    </div>
  );
}
