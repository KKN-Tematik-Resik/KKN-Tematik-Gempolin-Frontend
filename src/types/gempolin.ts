export type JenisSampah = "organik" | "anorganik" | "residu" | "lainnya";

export interface GempolinHarianTotal {
  tanggal: string; // "YYYY-MM-DD", tanggal diolah WIB (BR-04)
  requestCount: number;
  beratTerolah: number; // kg
  beratVerifikasi: number; // kg
}

export interface GempolinRtSummary {
  rwId: string;
  rwNama: string;
  rtId: string;
  rtNama: string;
  totalRequest: number;
  totalTerolah: number; // kg
  totalVerifikasi: number; // kg
  // Komposisi per RT belum dikirim API → null, tampil "—".
  organikKg: number | null;
  anorganikKg: number | null;
  residuKg: number | null;
}

export interface GempolinBulananSummary {
  periode: string; // "2026-11" (YYYY-MM)
  label: string; // "November 2026"
  singkatan: string; // "Nov 26"
  totalRequest: number;
  totalTerolah: number; // kg
  totalVerifikasi: number; // kg
}

export interface GempolinKomposisiSummary {
  jenis: JenisSampah;
  label: string;
  totalTerolah: number; // kg; terolah atau verifikasi, sesuai keterangan di label
  persentase: number | null;
}

export interface GempolinTotals {
  requestCount: number;
  processedRequestCount: number;
  verifiedKg: number;
  processedKg: number;
  missingProcessedCount: number;
}

export interface GempolinDataset {
  periode: string | null; // YYYY-MM atau null = seluruh periode
  bandingkan: string | null; // pilihan pembanding; tetap terisi walau comparison null
  periodeLabel: string;
  monthOptions: { periode: string; label: string }[]; // bulan bertren + bulan yang sedang dipilih
  jenisSampah: string | null;
  wasteTypeOptions: string[];
  wasteTypeFilterAvailable: boolean;
  totals: GempolinTotals | null; // null = sumber tidak tersedia (BR-07)
  monthly: GempolinBulananSummary[];
  daily: GempolinHarianTotal[];
  perRt: GempolinRtSummary[];
  composition: GempolinKomposisiSummary[];
  comparison: { bandingkan: string; main: GempolinTotals; other: GempolinTotals } | null;
}
