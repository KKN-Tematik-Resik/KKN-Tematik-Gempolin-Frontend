// Region RT dari /participation/map → hierarki Kelurahan > RW > RT untuk A-04.
import { ApiError } from "@/lib/api/client";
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
  for (const { region, counts: c, indicators: i } of rtRegions) {
    if (region.level !== "rt" || !region.rw || !region.rt) continue;
    const list = byRw.get(region.rw) ?? [];
    // BR-07: flag `available` indikator ikut ke agregat; counts mentah tidak boleh menggantikannya.
    list.push({
      id: `rw-${region.rw}-rt-${region.rt}`,
      kodeRt: `RT ${region.rt}`,
      namaRt: `RT ${region.rt}`,
      kodeRw: `RW ${region.rw}`,
      rumah: {
        terdata: c.houses_total,
        memilah: c.houses_sorting,
        mengolah: c.houses_processing,
        memilahAvailable: i.houses_sorting.available,
        mengolahAvailable: i.houses_processing.available,
      },
      kk: {
        terdata: c.households_total,
        memilah: c.households_sorting,
        mengolah: c.households_processing,
        memilahAvailable: i.households_sorting.available,
        mengolahAvailable: i.households_processing.available,
      },
      warga: {
        terdata: c.residents_total,
        memilah: c.residents_sorting,
        mengolah: c.residents_processing,
        memilahAvailable: i.residents_sorting.available,
        mengolahAvailable: i.residents_processing.available,
      },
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

/** Data pelengkap: galat selain 401 dicatat lalu menjadi null agar halaman utama tetap tampil. */
export async function nullUnless401<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) throw error;
    console.error("[demografi] status sumber gagal dimuat", error);
    return null;
  }
}

/** Item demography_snapshot dari /admin/sources/status; bila tidak ada, memakai metadata sumber dari peta. */
export function buildDemografiSourceStatus(
  sources: SourcesStatusResponse | null,
  fallback?: SourceMeta,
): SourceStatusItem {
  const item = sources?.data?.sources.find((s) => s.active.dataset_type === "demography_snapshot");
  const active = item?.active ?? fallback;
  const attempt = item?.latest_attempt;
  const available = active?.available ?? false;

  return {
    id: "demography",
    namaSumber: item?.name ?? "Demografi & Partisipasi",
    kategori: "Survei Rumah Tangga & Pilah-Olah",
    frekuensi: "Bulanan",
    periodeLaporan: !available
      ? "Data tidak tersedia"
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

/** Kelengkapan data per RT; syarat RT harus sama dengan buildDemografiDataset. */
export function buildDemografiCompleteness(regions: ParticipationRegion[]): {
  completeCount: number;
  incompleteCount: number;
  totalCount: number;
} {
  const rts = regions.filter(
    ({ region }) => region.level === "rt" && Boolean(region.rw) && Boolean(region.rt),
  );
  const completeCount = rts.filter((r) => r.complete).length;
  return { completeCount, incompleteCount: rts.length - completeCount, totalCount: rts.length };
}
