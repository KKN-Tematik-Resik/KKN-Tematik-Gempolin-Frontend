import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { adminProfilMockData } from "@/data/mock/profil-data";
import type { Metadata } from "next";
import ProfilClient from "./components/profil-client";

export const metadata: Metadata = {
  title: "Profil & Keamanan Admin | Gempolin Kelurahan Gempolsari",
  description:
    "Profil, ganti kata sandi, dan pengelolaan sesi perangkat akun Admin Kelurahan Gempolsari",
};

export default function ProfilAdminPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Profil & Keamanan Admin" />
      <ProfilClient initialData={adminProfilMockData} />
    </div>
  );
}
