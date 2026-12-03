import { Badge } from "@/components/ui/badge";
import { AlertIcon, CheckCircleIcon, DatabaseIcon } from "@/icons";
import type { BankSampahSourceMeta } from "@/types/bank-sampah";

export interface SourceStatusCardProps {
  meta: BankSampahSourceMeta;
}

export default function SourceStatusCard({ meta }: SourceStatusCardProps) {
  const isMutakhir = meta.status === "mutakhir";

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Status Sumber Data
            </span>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
              <DatabaseIcon className="size-3.5 shrink-0 text-brand-600 dark:text-brand-400" />
              <span>{meta.saluranIntegrasi}</span>
            </p>
          </div>
          <Badge
            variant="light"
            color={isMutakhir ? "success" : "warning"}
            size="sm"
            className="shrink-0 whitespace-nowrap"
          >
            {isMutakhir ? (
              <>
                <CheckCircleIcon className="size-3" />
                <span>Terkini</span>
              </>
            ) : (
              <>
                <AlertIcon className="size-3" />
                <span>Perlu Diperbarui</span>
              </>
            )}
          </Badge>
        </div>

        {/* BR-11: Pemisahan 3 waktu (Periode Data, Waktu Sumber, Waktu Impor) */}
        <dl className="mt-4 space-y-2 border-t border-gray-100 pt-3 text-xs dark:border-gray-800">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">Periode Data</dt>
            <dd className="text-end font-medium text-gray-800 tabular-nums dark:text-gray-200">
              {meta.periodeData}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">
              Waktu Sumber (WIB)
            </dt>
            <dd className="text-end font-medium text-gray-800 tabular-nums dark:text-gray-200">
              {meta.waktuSumberWib}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">
              Waktu Impor (WIB)
            </dt>
            <dd className="text-end font-medium text-gray-800 tabular-nums dark:text-gray-200">
              {meta.waktuImporWib}
            </dd>
          </div>
        </dl>
      </div>

      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
        {meta.catatanStatus}
      </p>
    </div>
  );
}
