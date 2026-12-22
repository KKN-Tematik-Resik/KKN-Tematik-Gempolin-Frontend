import { Badge } from "@/components/ui/badge";
import { importStatusLabel } from "@/lib/import/schemas";
import type { SuperadminDashboard } from "@/lib/superadmin/api";
import { formatWibTimestamp } from "@/utils";

interface DashboardHighlightsProps {
  sources: SuperadminDashboard["data_freshness_and_sources"];
  latestAdmins: SuperadminDashboard["admin_summary"]["latest_admins"];
}

export default function DashboardHighlights({
  sources,
  latestAdmins,
}: DashboardHighlightsProps) {
  return (
    <div className="grid gap-4 text-sm tabular-nums lg:grid-cols-2">
      <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-balance font-semibold text-gray-900 dark:text-white">
          Status sumber data
        </h2>
        {sources.length > 0 ? (
          <ul className="mt-3 divide-y divide-gray-100 dark:divide-gray-800">
            {sources.map(({ code, name, active, latest_attempt }) => (
              <li key={code} className="space-y-1 py-2 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {name}
                  </span>
                  <Badge color={active.available ? "success" : "gray"} size="sm">
                    {active.available ? "Tersedia" : "Data tidak tersedia"}
                  </Badge>
                </div>
                <div className="space-y-1 text-xs text-pretty text-gray-500 dark:text-gray-400">
                  {active.available && active.published_at ? (
                    <p>Data terbit {formatWibTimestamp(active.published_at)}</p>
                  ) : null}
                  <p>
                    {latest_attempt
                      ? `Impor terakhir · ${importStatusLabel(latest_attempt.status)} · ${formatWibTimestamp(latest_attempt.received_at)}`
                      : "Belum ada riwayat impor"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-pretty text-gray-500 dark:text-gray-400">
            Status sumber data belum tersedia.
          </p>
        )}
      </section>
      <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-balance font-semibold text-gray-900 dark:text-white">
          Admin terbaru
        </h2>
        {latestAdmins.length > 0 ? (
          <ul className="mt-3 divide-y divide-gray-100 dark:divide-gray-800">
            {latestAdmins.slice(0, 3).map((admin) => (
              <li key={admin.id} className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-gray-700 dark:text-gray-300">
                    {admin.name}
                  </p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                    @{admin.username} · {formatWibTimestamp(admin.created_at)}
                  </p>
                </div>
                <Badge color={admin.is_active ? "success" : "gray"} size="sm">
                  {admin.is_active ? "Aktif" : "Nonaktif"}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-pretty text-gray-500 dark:text-gray-400">
            Daftar admin terbaru belum tersedia.
          </p>
        )}
      </section>
    </div>
  );
}
