// TypeScript Strict Types untuk P-01: Dashboard Publik (FS-01 V3)
// Mematuhi Zero any policy dan aturan privasi warga BR-01

export type PeriodGranularity = "semua" | "harian" | "mingguan" | "bulanan" | "kustom";
export type ObjectFilterType = "rumah" | "kk" | "warga";
export type ActivityFilterType = "memilah" | "mengolah";

export interface PublicFilterState {
  periodMode: PeriodGranularity;
  selectedDate: string; // YYYY-MM-DD (WIB) untuk mode harian
  selectedWeek: string; // YYYY-Www untuk mode mingguan
  selectedMonth: string; // YYYY-MM untuk mode bulanan
  startDate: string; // YYYY-MM-DD (WIB) untuk rentang kustom
  endDate: string; // YYYY-MM-DD (WIB) untuk rentang kustom
  rw: string; // "all" atau "RW 01", dst.
  rt: string; // "all" atau "RT 01", dst.
  objek: ObjectFilterType;
  aktivitas: ActivityFilterType;
}

export interface ProcessingMethodMetric {
  method: string;
  requestCount: number;
}

export interface PublicRtItem {
  id: string;
  rw: string;
  rt: string;
  kodeWilayah: string;
  periode: string; // YYYY-MM
  // Demografi & Partisipasi (Sumber: Demografi / Survei)
  totalRumah: number | null;
  totalKk: number | null;
  totalWarga: number | null;
  rumahMemilah: number | null;
  rumahMengolah: number | null;
  kkMemilah: number | null;
  kkMengolah: number | null;
  wargaMemilah: number | null;
  wargaMengolah: number | null;
  // Operasional Gempolin (Sumber Terpisah)
  gempolinRequests: number | null;
  gempolinVerifiedKg: number | null;
  gempolinProcessedRequests: number | null;
  sampahOrganikKg: number | null;
  sampahNonOrganikKg: number | null;
}

export interface PublicDailyOperationalItem {
  tanggal: string; // YYYY-MM-DD (WIB)
  weekKey: string; // YYYY-Www
  monthKey: string; // YYYY-MM
  rw: string;
  rt: string;
  gempolinRequests: number;
  gempolinVerifiedKg: number;
  gempolinProcessedRequests: number;
  sampahOrganikKg: number;
  sampahNonOrganikKg: number;
  metodePengolahan: ProcessingMethodMetric[];
}

export interface MonthlyTrendItem {
  periodeKey: string;
  label: string;
  gempolinVerifiedKg: number;
  gempolinRequests: number;
  gempolinProcessedRequests: number;
}

export interface AggregatedIndicator {
  numerator: number;
  denominator: number;
  percentage: number | null; // null jika denominator <= 0 (BR-07)
}

export interface PublicParticipationIndicators {
  rumahMemilah: AggregatedIndicator;
  rumahMengolah: AggregatedIndicator;
  kkMemilah: AggregatedIndicator;
  kkMengolah: AggregatedIndicator;
  wargaMemilah: AggregatedIndicator;
  wargaMengolah: AggregatedIndicator;
}

export interface GroupFreshnessMeta {
  periodLabel: string;
  lastUpdatedWib: string;
  isStale?: boolean;
}

export interface RtWasteBreakdownItem {
  id: string;
  rw: string;
  rt: string;
  verifiedKg: number;
  processedKg: number;
  requestCount: number;
}

export interface PublicTrendPoint {
  key: string;
  label: string;
  verifiedKg: number;
  processedKg: number;
  requestCount: number;
  processedRequests: number;
}

export interface PublicDashboardOptions {
  latestDate: string; // YYYY-MM-DD tanggal data Gempolin terakhir
  availableMonths: { key: string; label: string }[]; // terbaru dulu
  availableWeeks: { key: string; label: string }[]; // minggu ISO, terbaru dulu

  availableRws: string[];
  rtsByRw: Record<string, string[]>;
}

// Payload agregat aman untuk Dashboard Publik (FR-11: tanpa data pribadi/internal)
export interface PublicDashboardViewModel {
  scopeLabel: string;
  periodLabel: string;
  hasAnyData: boolean;
  demografi: {
    available: boolean;
    meta: GroupFreshnessMeta;
    totalRumah: number | null;
    totalKk: number | null;
    totalWarga: number | null;
    indicators: PublicParticipationIndicators;
  };
  gempolin: {
    available: boolean;
    meta: GroupFreshnessMeta;
    totalRequests: number | null;
    verifiedWeightKg: number | null;
    processedRequests: number | null;
    organikKg: number | null;
    nonOrganikKg: number | null;
    processingMethodAvailable: boolean;
    metodeBreakdown: ProcessingMethodMetric[];
    rtBreakdown: RtWasteBreakdownItem[];
    trendPoints: PublicTrendPoint[];
  };
}
