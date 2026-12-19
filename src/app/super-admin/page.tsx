import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import { getAdminDirectory, getSuperadminDashboard } from "@/lib/superadmin/api";
import { parseAdminSort } from "./components/admin-table-utils";
import DashboardHighlights from "./components/dashboard-highlights";
import SuperAdminShell from "./components/super-admin-shell";

export const metadata = {
  title: "Kelola Admin | Super Admin Gempolin",
  description: "Daftar dan Pengelolaan Akun Admin Kelurahan Gempolsari",
};

interface SuperAdminPageProps {
  searchParams: Promise<{ sort?: string | string[] }>;
}

export default async function SuperAdminPage({ searchParams }: SuperAdminPageProps) {
  const [token, params] = await Promise.all([requireToken(), searchParams]);
  const sort = parseAdminSort(params.sort);
  const [dashboard, directory] = await Promise.all([
    withAuthRedirect(getSuperadminDashboard(token)),
    withAuthRedirect(getAdminDirectory(token, sort)),
  ]);
  const { latest_admins, ...summary } = dashboard.admin_summary;
  return (
    <SuperAdminShell
      admins={directory.admins}
      totalAdmins={directory.total}
      sort={sort}
      summary={summary}
      sessionSummary={dashboard.session_summary}
    >
      <DashboardHighlights
        sources={dashboard.data_freshness_and_sources}
        latestAdmins={latest_admins}
      />
    </SuperAdminShell>
  );
}
