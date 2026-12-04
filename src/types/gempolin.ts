export type MetodePengolahan =
  | "komposting"
  | "maggot"
  | "daur_ulang"
  | "residu";

export type JenisSampah = "organik" | "anorganik" | "residu";

export type RequestStatus = "menunggu" | "diproses" | "selesai" | "ditolak";

export interface GempolinHarian {
  tanggal: string; // ISO date string "YYYY-MM-DD", zona WIB
  beratTerolah: number; // kg, berat yang benar-benar diolah
  beratVerifikasi: number; // kg, berat setelah verifikasi
  rwId: string; // e.g. "RW-01"
  rwNama: string; // e.g. "RW 01"
  rtId: string; // e.g. "RW-01-RT-01"
  rtNama: string; // e.g. "RT 01"
  requestCount: number; // jumlah request pengolahan hari itu
  metodePengolahan: MetodePengolahan;
  jenisSampah: JenisSampah;
}

export interface GempolinRtSummary {
  rwId: string;
  rwNama: string;
  rtId: string;
  rtNama: string;
  totalRequest: number;
  totalTerolah: number; // kg
  totalVerifikasi: number; // kg
  organikKg: number;
  anorganikKg: number;
  residuKg: number;
}

export interface GempolinPeriodeSummary {
  periode: string; // "2026-11" (YYYY-MM)
  label: string; // "November 2026"
  totalRequest: number;
  totalTerolah: number; // kg
}

export interface GempolinBulananSummary {
  periode: string; // "2026-11" (YYYY-MM)
  label: string; // "November 2026"
  singkatan: string; // "Nov 26"
  totalRequest: number;
  totalTerolah: number; // kg
  totalVerifikasi: number; // kg
}

export interface GempolinMetodeSummary {
  metode: MetodePengolahan;
  label: string;
  totalRequest: number;
  totalTerolah: number; // kg
  persentase: number; // % terhadap total terolah
}

export interface GempolinKomposisiSummary {
  jenis: JenisSampah;
  label: string;
  totalTerolah: number; // kg
  persentase: number;
}

export interface GempolinStatusSummary {
  status: RequestStatus;
  label: string;
  count: number; // satuan request
  persentase: number;
}

export interface GempolinMockData {
  periode: GempolinPeriodeSummary;
  periodeSebelumnya: GempolinPeriodeSummary;
  riwayatBulanan: GempolinBulananSummary[];
  harian: GempolinHarian[];
  perRt: GempolinRtSummary[];
}
