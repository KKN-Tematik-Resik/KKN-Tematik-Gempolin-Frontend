// Region RT dari /participation/map → hierarki Kelurahan > RW > RT untuk A-04.
import type { ParticipationRegion, SourceMeta, SourcesStatusResponse } from "@/lib/api/report-schemas";
import { importStatusLabel } from "@/lib/import/schemas";
import type { DemografiDataset, DemografiRtData, DemografiRwData } from "@/types/demografi";
import type { SourceStatusItem } from "@/types/sinkronisasi";
import { aggregateDemografiMetrics } from "@/utils/calculations";
import { formatNumber, formatWibDate, formatWibTimestamp } from "@/utils/formatters";

// Tanggal kalender WIB (UTC+7) dari timestamp ISO (BR-04).
const wibDay = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10);

export function buildDemografiDataset(rtRegions: ParticipationRegion[], source: SourceMeta): DemografiDataset {
  const byRw = new Map<string, DemografiRtData[]>();
  for (const { region, counts: c } of rtRegions) {
    if (region.level !== "rt" || !region.rw || !region.rt) continue;
    const list = byRw.get(region.rw) ?? [];
    list.push({
      id: `rw-${region.rw}-rt-${region.rt}`,
      kodeRt: `RT ${region.rt}`,
      namaRt: `RT ${region.rt}`,
      kodeRw: `RW ${region.rw}`,
      rumah: { terdata: c.houses_total, memilah: c.houses_sorting, mengolah: c.houses_processing },
      kk: { terdata: c.households_total, memilah: c.households_sorting, mengolah: c.households_processing },
      warga: { terdata: c.residents_total, memilah: c.residents_sorting, mengolah: c.residents_processing },
    });
    byRw.set(region.rw, list);
  }

  // BR-06: RW & kelurahan = Σ pembilang / Σ penyebut RT, bukan rata-rata persen.
  const daftarRw: DemografiRwData[] = [...byRw.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([rw, daftarRt]) => ({
      id: `rw-${rw}`,
      kodeRw: `RW ${rw}`,
      namaRw: `RW ${rw}`,
      rumah: aggregateDemografiMetrics(daftarRt.map((rt) => rt.rumah)),
      kk: aggregateDemografiMetrics(daftarRt.map((rt) => rt.kk)),
      warga: aggregateDemografiMetrics(daftarRt.map((rt) => rt.warga)),
      daftarRt,
    }));

  return {
    periode: "",
    label: `Snapshot terbaru · diterima ${source.received_at ? formatWibDate(wibDay(source.received_at)) : "-"}`,
    summary: {
      rumah: aggregateDemografiMetrics(daftarRw.map((rw) => rw.rumah)),
      kk: aggregateDemografiMetrics(daftarRw.map((rw) => rw.kk)),
      warga: aggregateDemografiMetrics(daftarRw.map((rw) => rw.warga)),
    },
    daftarRw,
  };
}

/** Item demography_snapshot dari /admin/sources/status; tetap aman bila sumbernya belum ada di respons. */
export function buildDemografiSourceStatus(sources: SourcesStatusResponse): SourceStatusItem {
  const item = sources.data?.sources.find((s) => s.active.dataset_type === "demography_snapshot");
  const active = item?.active;
  const attempt = item?.latest_attempt;
  const available = active?.available ?? false;

  return {
    id: "demography",
    namaSumber: item?.name ?? "Demografi & Partisipasi",
    kategori: "Survei Rumah Tangga & Pilah-Olah",
    frekuensi: "Bulanan",
    periodeLaporan: !available
      ? "-"
      : active?.period_start && active.period_end
        ? `${formatWibDate(active.period_start)} – ${formatWibDate(active.period_end)}`
        : "Snapshot terbaru",
    waktuSumber: active?.source_updated_at ? formatWibTimestamp(active.source_updated_at) : "Tidak diketahui",
    waktuImpor: formatWibTimestamp(active?.received_at),
    status: available ? "mutakhir" : "perlu_pembaruan",
    keterangan: attempt
      ? `Impor terakhir: ${importStatusLabel(attempt.status)} · ${formatNumber(attempt.valid_rows)} baris valid.`
      : available
        ? "Data aktif dan tampil di dashboard."
        : "Belum ada data aktif dari sumber ini.",
    href: "/admin/demografi",
  };
}

/** Kelengkapan data per RT; region tingkat RW/kelurahan tidak ikut dihitung. */
export function buildDemografiCompleteness(regions: ParticipationRegion[]): {
  completeCount: number;
  incompleteCount: number;
  totalCount: number;
} {
  const rts = regions.filter((r) => r.region.level === "rt");
  const completeCount = rts.filter((r) => r.complete).length;
  return { completeCount, incompleteCount: rts.length - completeCount, totalCount: rts.length };
}
