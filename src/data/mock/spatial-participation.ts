import type { RtParticipationRecord } from "@/types/spatial";

// 67 RT dan RW riil yang terpetakan 1-to-1 dengan public/data/gempolsari-rt.geojson
const RT_RW_PAIRS: Array<{ rt: string; rw: string }> = [
  { rt: "RT 001", rw: "RW 001" },
  { rt: "RT 001", rw: "RW 002" },
  { rt: "RT 001", rw: "RW 003" },
  { rt: "RT 001", rw: "RW 004" },
  { rt: "RT 001", rw: "RW 005" },
  { rt: "RT 001", rw: "RW 006" },
  { rt: "RT 001", rw: "RW 007" },
  { rt: "RT 001", rw: "RW 008" },
  { rt: "RT 001", rw: "RW 009" },
  { rt: "RT 001", rw: "RW 010" },
  { rt: "RT 002", rw: "RW 001" },
  { rt: "RT 002", rw: "RW 002" },
  { rt: "RT 002", rw: "RW 003" },
  { rt: "RT 002", rw: "RW 004" },
  { rt: "RT 002", rw: "RW 005" },
  { rt: "RT 002", rw: "RW 006" },
  { rt: "RT 002", rw: "RW 007" },
  { rt: "RT 002", rw: "RW 008" },
  { rt: "RT 002", rw: "RW 009" },
  { rt: "RT 002", rw: "RW 010" },
  { rt: "RT 003", rw: "RW 001" },
  { rt: "RT 003", rw: "RW 002" },
  { rt: "RT 003", rw: "RW 003" },
  { rt: "RT 003", rw: "RW 004" },
  { rt: "RT 003", rw: "RW 005" },
  { rt: "RT 003", rw: "RW 006" },
  { rt: "RT 003", rw: "RW 007" },
  { rt: "RT 003", rw: "RW 008" },
  { rt: "RT 003", rw: "RW 009" },
  { rt: "RT 003", rw: "RW 010" },
  { rt: "RT 004", rw: "RW 001" },
  { rt: "RT 004", rw: "RW 002" },
  { rt: "RT 004", rw: "RW 003" },
  { rt: "RT 004", rw: "RW 004" },
  { rt: "RT 004", rw: "RW 005" },
  { rt: "RT 004", rw: "RW 006" },
  { rt: "RT 004", rw: "RW 007" },
  { rt: "RT 004", rw: "RW 008" },
  { rt: "RT 004", rw: "RW 009" },
  { rt: "RT 004", rw: "RW 010" },
  { rt: "RT 005", rw: "RW 002" },
  { rt: "RT 005", rw: "RW 004" },
  { rt: "RT 005", rw: "RW 005" },
  { rt: "RT 005", rw: "RW 006" },
  { rt: "RT 005", rw: "RW 007" },
  { rt: "RT 005", rw: "RW 008" },
  { rt: "RT 005", rw: "RW 009" },
  { rt: "RT 005", rw: "RW 010" },
  { rt: "RT 006", rw: "RW 002" },
  { rt: "RT 006", rw: "RW 004" },
  { rt: "RT 006", rw: "RW 005" },
  { rt: "RT 006", rw: "RW 008" },
  { rt: "RT 006", rw: "RW 009" },
  { rt: "RT 006", rw: "RW 010" },
  { rt: "RT 007", rw: "RW 004" },
  { rt: "RT 007", rw: "RW 005" },
  { rt: "RT 007", rw: "RW 008" },
  { rt: "RT 007", rw: "RW 009" },
  { rt: "RT 007", rw: "RW 010" },
  { rt: "RT 008", rw: "RW 004" },
  { rt: "RT 008", rw: "RW 010" },
  { rt: "RT 009", rw: "RW 004" },
  { rt: "RT 009", rw: "RW 010" },
  { rt: "RT 010", rw: "RW 004" },
  { rt: "RT 011", rw: "RW 004" },
  { rt: "RT 012", rw: "RW 004" },
  { rt: "RT 013", rw: "RW 004" },
];

/**
 * Pola deterministik untuk memproduksi angka mock yang realistis dan beragam
 */
function createMockRtRecord(
  rt: string,
  rw: string,
  index: number,
): Omit<RtParticipationRecord, "totals"> {
  // Skenario batas BR-07: RT 013 RW 004 memiliki penyebut 0 (area baru / belum ada warga)
  if (rt === "RT 013" && rw === "RW 004") {
    return {
      rt,
      rw,
      indicators: {
        rumah_memilah: { numerator: 0, denominator: 0 },
        rumah_mengolah: { numerator: 0, denominator: 0 },
        kk_memilah: { numerator: 0, denominator: 0 },
        kk_mengolah: { numerator: 0, denominator: 0 },
        warga_memilah: { numerator: 0, denominator: 0 },
        warga_mengolah: { numerator: 0, denominator: 0 },
      },
    };
  }

  // Base demografi rata-rata RT di Kelurahan Gempolsari
  const baseRumah = 60 + ((index * 7) % 65); // 60 - 124 rumah
  const baseKk = Math.round(baseRumah * 1.2);  // ~1.2 KK per rumah
  const baseWarga = Math.round(baseKk * 3.4);  // ~3.4 jiwa per KK

  // Faktor rasio partisipasi beragam dari 12% s.d. 95%
  const factor = (15 + ((index * 13) % 82)) / 100;
  const processFactor = factor * 0.75; // Mengolah biasanya sedikit lebih rendah dari memilah

  return {
    rt,
    rw,
    indicators: {
      rumah_memilah: {
        numerator: Math.round(baseRumah * factor),
        denominator: baseRumah,
      },
      rumah_mengolah: {
        numerator: Math.round(baseRumah * processFactor),
        denominator: baseRumah,
      },
      kk_memilah: {
        numerator: Math.round(baseKk * factor),
        denominator: baseKk,
      },
      kk_mengolah: {
        numerator: Math.round(baseKk * processFactor),
        denominator: baseKk,
      },
      warga_memilah: {
        numerator: Math.round(baseWarga * factor),
        denominator: baseWarga,
      },
      warga_mengolah: {
        numerator: Math.round(baseWarga * processFactor),
        denominator: baseWarga,
      },
    },
  };
}

// Bridge sementara hingga A-04 (Task 9) memakai API: totals diturunkan dari penyebut.
export const MOCK_SPATIAL_PARTICIPATION: RtParticipationRecord[] = RT_RW_PAIRS.map((pair, index) => {
  const record = createMockRtRecord(pair.rt, pair.rw, index);
  return {
    ...record,
    totals: {
      rumah: record.indicators.rumah_memilah.denominator,
      kk: record.indicators.kk_memilah.denominator,
      warga: record.indicators.warga_memilah.denominator,
    },
  };
});
