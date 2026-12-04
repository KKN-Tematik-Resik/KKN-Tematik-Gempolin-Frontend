import type { SinkronisasiDataset } from "@/types/sinkronisasi";
import SourceStatusTable from "./source-status-table";
import SummaryCards from "./summary-cards";
import SyncAuditTable from "./sync-audit-table";

export interface SinkronisasiClientProps {
  dataset: SinkronisasiDataset;
}

export default function SinkronisasiClient({
  dataset,
}: SinkronisasiClientProps) {
  const sourceNames = dataset.sources.map((source) => source.namaSumber);

  return (
    <div className="space-y-6">
      {/* 1. Kartu KPI Ringkasan Kemutakhiran */}
      <SummaryCards stats={dataset.stats} />

      {/* 2. Tabel Status Kemutakhiran 3 Sumber Data (BR-11: 3 waktu terpisah) */}
      <SourceStatusTable sources={dataset.sources} />

      {/* 3. Tabel Riwayat Pembaruan & Audit Log Transaksi (BR-10 + Paginasi) */}
      <SyncAuditTable logs={dataset.logs} sourceNames={sourceNames} />
    </div>
  );
}
