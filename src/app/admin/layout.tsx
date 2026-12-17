import { requireUser } from "@/lib/auth/dal";
import AdminShell from "@/layout/app-layout/admin-shell";

// Server Component: layout tidak butuh "use client".
// Interaktivitas sidebar/header ditangani oleh AdminShell (client leaf).
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireUser("admin");
  return (
    <AdminShell user={{ name: user.name, email: user.email, role: user.role }}>
      {children}
    </AdminShell>
  );
}
