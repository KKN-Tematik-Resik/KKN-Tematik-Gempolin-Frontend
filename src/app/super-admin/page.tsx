import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import { getAdmins, getSuperadminDashboard } from "@/lib/superadmin/api";
import SuperAdminShell from "./components/super-admin-shell";

export const metadata = {
  title: "Kelola Admin | Super Admin Gempolin",
  description: "Daftar dan Pengelolaan Akun Admin Kelurahan Gempolsari",
};

export default async function SuperAdminPage() {
  const token = await requireToken();
  const [dashboard, admins] = await Promise.all([
    withAuthRedirect(getSuperadminDashboard(token)),
    withAuthRedirect(getAdmins(token)),
  ]);
  return (
    <SuperAdminShell
      admins={admins}
      summary={dashboard.admin_summary}
      sessionSummary={dashboard.session_summary}
    />
  );
}
