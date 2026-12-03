/**
 * Kontrak tipe data domain Informasi Bank Sampah (A-05 / FS-06).
 * Patuh pada BR-01 (tanpa PII warga), BR-07 (null vs 0 kg), BR-09 (tanpa transaksi keuangan),
 * BR-11 (pemisahan 3 waktu), dan FR-54 (integrasi pasif tanpa kontrol perangkat IoT).
 */

export type BankSampahCategoryGroup =
  | "plastik"
  | "kertas"
  | "logam_kaca"
  | "lainnya";

export type BankSampahSyncStatus = "mutakhir" | "perlu_pembaruan";

export interface BankSampahCategoryItem {
  id: string;
  kode: string;
  namaKategori: string;
  kelompok: BankSampahCategoryGroup;
  /** Berat terpilah dalam kg. Nilai 0 adalah nol nyata; null menandakan data belum tersedia (BR-07). */
  beratKg: number | null;
  /** Berat terpilah pada bulan sebelumnya (kg) untuk komparasi tren. */
  beratBulanLaluKg: number | null;
  /** Jumlah frekuensi penyetoran agregat (tanpa identitas nasabah, BR-01). */
  jumlahSetoran: number | null;
}

export interface BankSampahMonthlyPoint {
  periode: string;
  labelSingkat: string;
  totalBeratKg: number | null;
  totalSetoran: number | null;
}

export interface BankSampahSourceMeta {
  namaSumber: string;
  saluranIntegrasi: string;
  /** BR-11: Periode cakupan data laporan */
  periodeData: string;
  /** BR-11: Waktu pembaruan dari sumber lapangan / API timbangan pasif (WIB) */
  waktuSumberWib: string;
  /** BR-11: Waktu berkas/data berhasil diimpor ke sistem (WIB) */
  waktuImporWib: string;
  status: BankSampahSyncStatus;
  catatanStatus: string;
}

export interface BankSampahPeriodData {
  periode: string;
  label: string;
  totalBeratKg: number | null;
  previousTotalBeratKg: number | null;
  totalSetoran: number | null;
  previousTotalSetoran: number | null;
  jumlahUnitAktif: number | null;
  sumber: BankSampahSourceMeta;
  kategori: BankSampahCategoryItem[];
}

export interface BankSampahDataset {
  defaultPeriode: string;
  daftarPeriode: BankSampahPeriodData[];
  trenBulanan: BankSampahMonthlyPoint[];
}
