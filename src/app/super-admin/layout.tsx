import { requireUser } from "@/lib/auth/dal";
import AdminShell from "@/layout/app-layout/admin-shell";
import { superAdminNavItems } from "@/layout/app-layout/sidebar/data";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Super Admin — Gempolin Kelurahan Gempolsari",
  description: "Panel Super Admin Pengelolaan Akun Admin Kelurahan Gempolsari",
};

// Server Component: layout tidak butuh "use client".
// Menggunakan AdminShell yang identik dengan Admin Kelurahan, namun dengan 1 menu sidebar (CRUD User).
export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireUser("superadmin");
  return (
    <AdminShell
      customNavItems={superAdminNavItems}
      user={{ name: user.name, email: user.email, role: user.role }}
    >
      {children}
    </AdminShell>
  );
}
