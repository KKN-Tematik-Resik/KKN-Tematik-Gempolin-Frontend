import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertIcon, CheckCircleIcon } from "@/icons";
import type { SourceStatusItem } from "@/types/sinkronisasi";

export interface SourceStatusTableProps {
  sources: SourceStatusItem[];
}

function isPendingIntegration(id: string, status: SourceStatusItem["status"] | "belum_terintegrasi") {
  return status === "belum_terintegrasi" || id === "bank_sampah";
}

export default function SourceStatusTable({ sources }: SourceStatusTableProps) {
  return (
    <Card className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs lg:p-6 dark:border-gray-800 dark:bg-white/3">
      <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
        <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
          Status Kemutakhiran per Sumber Data
        </h3>
        <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
          Periode laporan, waktu pembaruan di sumber, dan waktu sistem menerima data aktif.
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <Table className="divide-y divide-gray-200 dark:divide-gray-800">
          <TableHeader className="bg-gray-50/80 dark:bg-white/3">
            <TableRow className="text-start text-xs font-semibold text-gray-500 dark:text-gray-400">
              <TableCell
                isHeader
                className="whitespace-nowrap py-3.5 ps-4 pe-4 text-start"
              >
                Sumber Data
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-4 py-3.5 text-start"
              >
                Periode Data
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-4 py-3.5 text-start"
              >
                Waktu Sumber (WIB)
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-4 py-3.5 text-start"
              >
                Data Aktif Diterima (WIB)
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap py-3.5 ps-4 pe-4 text-end"
              >
                Status Data
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800/60">
            {sources.map((item) => (
              <TableRow
                key={item.id}
                className="transition-colors hover:bg-gray-50/70 dark:hover:bg-white/2"
              >
                {/* Sumber Data */}
                <TableCell className="py-4 ps-4 pe-4">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white/90">
                      {item.namaSumber}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      {item.kategori} · Siklus: {item.frekuensi}
                    </p>
                    <p className="mt-1 text-xs text-gray-700 tabular-nums dark:text-gray-300">
                      {item.keterangan}
                    </p>
                  </div>
                </TableCell>

                {/* BR-11: Waktu 1 — Periode Data */}
                <TableCell className="whitespace-nowrap px-4 py-4 text-xs font-medium text-gray-800 dark:text-gray-200">
                  {item.periodeLaporan}
                </TableCell>

                {/* BR-11: Waktu 2 — Waktu Sumber Lapangan */}
                <TableCell className="whitespace-nowrap px-4 py-4 text-xs tabular-nums text-gray-600 dark:text-gray-400">
                  {item.waktuSumber}
                </TableCell>

                {/* BR-11: Waktu penerimaan data aktif, terpisah dari waktu terbit */}
                <TableCell className="whitespace-nowrap px-4 py-4 text-xs tabular-nums text-gray-600 dark:text-gray-400">
                  {item.waktuImpor}
                </TableCell>

                {/* Status */}
                <TableCell className="whitespace-nowrap py-4 ps-4 pe-4 text-end">
                  {isPendingIntegration(item.id, item.status) ? (
                    <Badge variant="light" color="gray" size="sm">
                      Belum terintegrasi
                    </Badge>
                  ) : item.status === "mutakhir" ? (
                    <Badge variant="light" color="success" size="sm">
                      <CheckCircleIcon className="size-3" />
                      <span>Aktif</span>
                    </Badge>
                  ) : (
                    <Badge variant="light" color="warning" size="sm">
                      <AlertIcon className="size-3" />
                      <span>Perlu Diperbarui</span>
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <footer className="border-t border-gray-100 pt-4 text-xs text-gray-500 tabular-nums dark:border-gray-800 dark:text-gray-400">
        Menampilkan {sources.length ? `1–${sources.length}` : "0"} dari {sources.length} sumber
      </footer>
    </Card>
  );
}
