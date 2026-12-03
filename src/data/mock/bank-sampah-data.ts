import type {
  BankSampahCategoryGroup,
  BankSampahCategoryItem,
  BankSampahDataset,
  BankSampahMonthlyPoint,
  BankSampahPeriodData,
  BankSampahSourceMeta,
} from "@/types/bank-sampah";

export const BANK_SAMPAH_GROUP_LABELS: Record<BankSampahCategoryGroup, string> =
  {
    plastik: "Plastik",
    kertas: "Kertas & Kardus",
    logam_kaca: "Logam & Kaca",
    lainnya: "Lainnya",
  };

export interface BankSampahCategoryTotals {
  totalBeratKg: number | null;
  totalSetoran: number | null;
  availableCount: number;
}

/**
 * Menghitung agregat berat (kg) dan jumlah setoran dari daftar kategori.
 * BR-07: nilai 0 ikut dihitung sebagai angka nyata; jika semua item null, hasilkan null.
 */
export function calculateBankSampahCategoryTotal(
  items: BankSampahCategoryItem[],
): BankSampahCategoryTotals {
  let beratSum = 0;
  let beratAvailable = 0;
  let setoranSum = 0;
  let setoranAvailable = 0;

  for (const item of items) {
    if (typeof item.beratKg === "number" && !Number.isNaN(item.beratKg)) {
      beratSum += item.beratKg;
      beratAvailable += 1;
    }
    if (
      typeof item.jumlahSetoran === "number" &&
      !Number.isNaN(item.jumlahSetoran)
    ) {
      setoranSum += item.jumlahSetoran;
      setoranAvailable += 1;
    }
  }

  return {
    totalBeratKg: beratAvailable > 0 ? Math.round(beratSum * 10) / 10 : null,
    totalSetoran: setoranAvailable > 0 ? setoranSum : null,
    availableCount: beratAvailable,
  };
}

/**
 * Menghitung porsi persentase kategori terhadap total berat periode.
 * BR-07: mengembalikan null bila pembilang null atau penyebut <= 0 / null.
 */
export function calculateCategoryShare(
  beratKg: number | null,
  totalBeratKg: number | null,
): number | null {
  if (
    beratKg === null ||
    totalBeratKg === null ||
    Number.isNaN(beratKg) ||
    Number.isNaN(totalBeratKg) ||
    beratKg < 0 ||
    totalBeratKg <= 0
  ) {
    return null;
  }
  return (beratKg / totalBeratKg) * 100;
}

/**
 * Menjepit nomor halaman paginasi agar selalu valid saat filter memperkecil jumlah baris.
 */
export function clampPaginationPage(
  requestedPage: number,
  totalItems: number,
  pageSize: number,
): number {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  return Math.min(Math.max(1, requestedPage), totalPages);
}

/**
 * Menyelesaikan periode aktif berdasarkan parameter URL `?periode=`.
 * Fallback aman ke `dataset.defaultPeriode` apabila parameter kosong atau tidak ditemukan.
 */
export function resolveBankSampahPeriod(
  dataset: BankSampahDataset,
  periodeParam: string | null | undefined,
): BankSampahPeriodData {
  if (periodeParam) {
    const matched = dataset.daftarPeriode.find(
      (item) => item.periode === periodeParam,
    );
    if (matched) {
      return matched;
    }
  }

  const defaultMatched = dataset.daftarPeriode.find(
    (item) => item.periode === dataset.defaultPeriode,
  );
  return defaultMatched ?? dataset.daftarPeriode[0];
}

interface RawPeriodConfig {
  periode: string;
  label: string;
  labelSingkat: string;
  jumlahUnitAktif: number;
  sumber: BankSampahSourceMeta;
  /** Berat (kg) dan jumlah setoran terurut untuk 12 kategori standar */
  entries: Array<{ beratKg: number | null; jumlahSetoran: number | null }>;
}

const CATEGORY_TEMPLATES: Array<{
  id: string;
  kode: string;
  namaKategori: string;
  kelompok: BankSampahCategoryGroup;
}> = [
  {
    id: "pet-bening",
    kode: "BS-01",
    namaKategori: "Botol Plastik PET Bening",
    kelompok: "plastik",
  },
  {
    id: "plastik-pp-hdpe",
    kode: "BS-02",
    namaKategori: "Plastik Keras PP / HDPE",
    kelompok: "plastik",
  },
  {
    id: "plastik-kemasan",
    kode: "BS-03",
    namaKategori: "Plastik Kemasan & Kresek Terpilah",
    kelompok: "plastik",
  },
  {
    id: "kardus-karton",
    kode: "BS-04",
    namaKategori: "Kardus & Karton Gelombang",
    kelompok: "kertas",
  },
  {
    id: "kertas-hvs",
    kode: "BS-05",
    namaKategori: "Kertas HVS & Arsip Putih",
    kelompok: "kertas",
  },
  {
    id: "koran-majalah",
    kode: "BS-06",
    namaKategori: "Koran, Buku & Majalah Bekas",
    kelompok: "kertas",
  },
  {
    id: "besi-logam",
    kode: "BS-07",
    namaKategori: "Besi & Logam Campuran",
    kelompok: "logam_kaca",
  },
  {
    id: "aluminium-kaleng",
    kode: "BS-08",
    namaKategori: "Aluminium & Kaleng Minuman",
    kelompok: "logam_kaca",
  },
  {
    id: "tembaga-kuningan",
    kode: "BS-09",
    namaKategori: "Tembaga & Kuningan Ringan",
    kelompok: "logam_kaca",
  },
  {
    id: "botol-kaca",
    kode: "BS-10",
    namaKategori: "Botol & Beling Kaca Terpilah",
    kelompok: "logam_kaca",
  },
  {
    id: "minyak-jelantah",
    kode: "BS-11",
    namaKategori: "Minyak Jelantah Rumah Tangga",
    kelompok: "lainnya",
  },
  {
    id: "elektronik-ringan",
    kode: "BS-12",
    namaKategori: "Komponen Elektronik Ringan",
    kelompok: "lainnya",
  },
];

const RAW_PERIODS: RawPeriodConfig[] = [
  {
    periode: "2026-06",
    label: "Juni 2026",
    labelSingkat: "Jun",
    jumlahUnitAktif: 4,
    sumber: {
      namaSumber: "Rekap Timbangan Bank Sampah",
      saluranIntegrasi: "File Excel (.xlsx) / API Timbangan Pasif",
      periodeData: "Juni 2026",
      waktuSumberWib: "30 Jun 2026, 16:45 WIB",
      waktuImporWib: "02 Jul 2026, 09:10 WIB",
      status: "perlu_pembaruan",
      catatanStatus:
        "Satu kategori (Elektronik Ringan) belum terlapor dari unit penimbangan.",
    },
    entries: [
      { beratKg: 312, jumlahSetoran: 68 },
      { beratKg: 218, jumlahSetoran: 52 },
      { beratKg: 145, jumlahSetoran: 44 },
      { beratKg: 420, jumlahSetoran: 76 },
      { beratKg: 164, jumlahSetoran: 38 },
      { beratKg: 112, jumlahSetoran: 29 },
      { beratKg: 185, jumlahSetoran: 31 },
      { beratKg: 94, jumlahSetoran: 28 },
      { beratKg: 28, jumlahSetoran: 9 },
      { beratKg: 138, jumlahSetoran: 25 },
      { beratKg: 76, jumlahSetoran: 22 },
      { beratKg: null, jumlahSetoran: null },
    ],
  },
  {
    periode: "2026-07",
    label: "Juli 2026",
    labelSingkat: "Jul",
    jumlahUnitAktif: 4,
    sumber: {
      namaSumber: "Rekap Timbangan Bank Sampah",
      saluranIntegrasi: "File Excel (.xlsx) / API Timbangan Pasif",
      periodeData: "Juli 2026",
      waktuSumberWib: "31 Jul 2026, 17:10 WIB",
      waktuImporWib: "01 Agu 2026, 08:40 WIB",
      status: "mutakhir",
      catatanStatus: "Rekap agregat bulanan dari 4 unit bank sampah lengkap.",
    },
    entries: [
      { beratKg: 334, jumlahSetoran: 72 },
      { beratKg: 226, jumlahSetoran: 55 },
      { beratKg: 152, jumlahSetoran: 46 },
      { beratKg: 438, jumlahSetoran: 81 },
      { beratKg: 170, jumlahSetoran: 40 },
      { beratKg: 118, jumlahSetoran: 31 },
      { beratKg: 192, jumlahSetoran: 33 },
      { beratKg: 98, jumlahSetoran: 30 },
      { beratKg: 31, jumlahSetoran: 11 },
      { beratKg: 144, jumlahSetoran: 27 },
      { beratKg: 82, jumlahSetoran: 24 },
      { beratKg: 14, jumlahSetoran: 5 },
    ],
  },
  {
    periode: "2026-08",
    label: "Agustus 2026",
    labelSingkat: "Agu",
    jumlahUnitAktif: 5,
    sumber: {
      namaSumber: "Rekap Timbangan Bank Sampah",
      saluranIntegrasi: "File Excel (.xlsx) / API Timbangan Pasif",
      periodeData: "Agustus 2026",
      waktuSumberWib: "31 Agu 2026, 17:20 WIB",
      waktuImporWib: "01 Sep 2026, 09:05 WIB",
      status: "mutakhir",
      catatanStatus: "Rekap agregat bulanan dari 5 unit bank sampah lengkap.",
    },
    entries: [
      { beratKg: 368, jumlahSetoran: 79 },
      { beratKg: 242, jumlahSetoran: 59 },
      { beratKg: 164, jumlahSetoran: 49 },
      { beratKg: 462, jumlahSetoran: 86 },
      { beratKg: 176, jumlahSetoran: 42 },
      { beratKg: 124, jumlahSetoran: 33 },
      { beratKg: 204, jumlahSetoran: 35 },
      { beratKg: 108, jumlahSetoran: 32 },
      { beratKg: 34, jumlahSetoran: 12 },
      { beratKg: 152, jumlahSetoran: 29 },
      { beratKg: 89, jumlahSetoran: 27 },
      { beratKg: 18, jumlahSetoran: 6 },
    ],
  },
  {
    periode: "2026-09",
    label: "September 2026",
    labelSingkat: "Sep",
    jumlahUnitAktif: 5,
    sumber: {
      namaSumber: "Rekap Timbangan Bank Sampah",
      saluranIntegrasi: "File Excel (.xlsx) / API Timbangan Pasif",
      periodeData: "September 2026",
      waktuSumberWib: "30 Sep 2026, 16:50 WIB",
      waktuImporWib: "01 Okt 2026, 08:50 WIB",
      status: "mutakhir",
      catatanStatus: "Rekap agregat bulanan dari 5 unit bank sampah lengkap.",
    },
    entries: [
      { beratKg: 352, jumlahSetoran: 75 },
      { beratKg: 235, jumlahSetoran: 57 },
      { beratKg: 158, jumlahSetoran: 47 },
      { beratKg: 448, jumlahSetoran: 83 },
      { beratKg: 172, jumlahSetoran: 41 },
      { beratKg: 120, jumlahSetoran: 32 },
      { beratKg: 198, jumlahSetoran: 34 },
      { beratKg: 102, jumlahSetoran: 31 },
      { beratKg: 32, jumlahSetoran: 11 },
      { beratKg: 148, jumlahSetoran: 28 },
      { beratKg: 94, jumlahSetoran: 28 },
      { beratKg: 12, jumlahSetoran: 4 },
    ],
  },
  {
    periode: "2026-10",
    label: "Oktober 2026",
    labelSingkat: "Okt",
    jumlahUnitAktif: 5,
    sumber: {
      namaSumber: "Rekap Timbangan Bank Sampah",
      saluranIntegrasi: "File Excel (.xlsx) / API Timbangan Pasif",
      periodeData: "Oktober 2026",
      waktuSumberWib: "31 Okt 2026, 17:05 WIB",
      waktuImporWib: "01 Nov 2026, 14:00 WIB",
      status: "mutakhir",
      catatanStatus: "Rekap agregat timbangan unit bank sampah tersimpan.",
    },
    entries: [
      { beratKg: 384, jumlahSetoran: 82 },
      { beratKg: 256, jumlahSetoran: 61 },
      { beratKg: 172, jumlahSetoran: 51 },
      { beratKg: 486, jumlahSetoran: 90 },
      { beratKg: 184, jumlahSetoran: 44 },
      { beratKg: 132, jumlahSetoran: 35 },
      { beratKg: 215, jumlahSetoran: 38 },
      { beratKg: 114, jumlahSetoran: 34 },
      { beratKg: 36, jumlahSetoran: 13 },
      { beratKg: 162, jumlahSetoran: 31 },
      { beratKg: 102, jumlahSetoran: 30 },
      { beratKg: 16, jumlahSetoran: 5 },
    ],
  },
  {
    periode: "2026-11",
    label: "November 2026",
    labelSingkat: "Nov",
    jumlahUnitAktif: 5,
    sumber: {
      namaSumber: "Rekap Timbangan Bank Sampah",
      saluranIntegrasi: "File Excel (.xlsx) / API Timbangan Pasif",
      periodeData: "November 2026",
      waktuSumberWib: "23 Nov 2026, 16:30 WIB",
      waktuImporWib: "24 Nov 2026, 08:45 WIB",
      status: "mutakhir",
      catatanStatus:
        "Data penimbangan agregat terbaru dari 5 unit bank sampah terverifikasi.",
    },
    entries: [
      { beratKg: 412, jumlahSetoran: 88 },
      { beratKg: 274, jumlahSetoran: 65 },
      { beratKg: 186, jumlahSetoran: 54 },
      { beratKg: 518, jumlahSetoran: 96 },
      { beratKg: 196, jumlahSetoran: 47 },
      { beratKg: 140, jumlahSetoran: 37 },
      { beratKg: 228, jumlahSetoran: 40 },
      { beratKg: 122, jumlahSetoran: 36 },
      { beratKg: 39, jumlahSetoran: 14 },
      { beratKg: 170, jumlahSetoran: 33 },
      { beratKg: 112, jumlahSetoran: 32 },
      // BR-07: nol nyata pada bulan berjalan (bukan null)
      { beratKg: 0, jumlahSetoran: 0 },
    ],
  },
];

function buildBankSampahDataset(): BankSampahDataset {
  const daftarPeriode: BankSampahPeriodData[] = [];
  const trenBulanan: BankSampahMonthlyPoint[] = [];

  for (let i = 0; i < RAW_PERIODS.length; i += 1) {
    const raw = RAW_PERIODS[i];
    const prevRaw = i > 0 ? RAW_PERIODS[i - 1] : null;

    const kategori: BankSampahCategoryItem[] = CATEGORY_TEMPLATES.map(
      (tpl, idx) => ({
        id: tpl.id,
        kode: tpl.kode,
        namaKategori: tpl.namaKategori,
        kelompok: tpl.kelompok,
        beratKg: raw.entries[idx].beratKg,
        beratBulanLaluKg: prevRaw ? prevRaw.entries[idx].beratKg : null,
        jumlahSetoran: raw.entries[idx].jumlahSetoran,
      }),
    );

    const totals = calculateBankSampahCategoryTotal(kategori);
    const prevTotals = i > 0 ? daftarPeriode[i - 1] : null;

    daftarPeriode.push({
      periode: raw.periode,
      label: raw.label,
      totalBeratKg: totals.totalBeratKg,
      previousTotalBeratKg: prevTotals ? prevTotals.totalBeratKg : null,
      totalSetoran: totals.totalSetoran,
      previousTotalSetoran: prevTotals ? prevTotals.totalSetoran : null,
      jumlahUnitAktif: raw.jumlahUnitAktif,
      sumber: raw.sumber,
      kategori,
    });

    trenBulanan.push({
      periode: raw.periode,
      labelSingkat: raw.labelSingkat,
      totalBeratKg: totals.totalBeratKg,
      totalSetoran: totals.totalSetoran,
    });
  }

  return {
    defaultPeriode: "2026-11",
    daftarPeriode,
    trenBulanan,
  };
}

export const bankSampahMockDataset: BankSampahDataset =
  buildBankSampahDataset();
