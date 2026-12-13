// Region RT dari /participation/map → hierarki Kelurahan > RW > RT untuk A-04.
import type { ParticipationRegion, SourceMeta } from "@/lib/api/report-schemas";
import type { DemografiDataset, DemografiRtData, DemografiRwData } from "@/types/demografi";
import { aggregateDemografiMetrics } from "@/utils/calculations";
import { formatWibDate } from "@/utils/formatters";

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
