import {
  mockDailyOperationalData,
  mockMonthlyTrends,
  mockPublicRtData,
  publicGroupMeta,
} from "@/data/mock/public-dashboard-data";
import type {
  AggregatedIndicator,
  ProcessingMethodMetric,
  PublicDailyOperationalItem,
  PublicDashboardOptions,
  PublicDashboardViewModel,
  PublicFilterState,
  PublicParticipationIndicators,
  PublicRtItem,
  PublicTrendPoint,
  RtWasteBreakdownItem,
} from "@/types/public-dashboard";

export const DEFAULT_PUBLIC_FILTER: PublicFilterState = {
  periodMode: "bulanan",
  selectedDate: "2026-11-10",
  selectedWeek: "2026-W45",
  selectedMonth: "2026-11",
  startDate: "2026-11-01",
  endDate: "2026-11-10",
  rw: "all",
  rt: "all",
  objek: "rumah",
  aktivitas: "memilah",
};

const WEEK_LABELS: Record<string, { label: string; monthKey: string }> = {
  "2026-W44": { label: "Minggu 44 (01 Nov 2026)", monthKey: "2026-11" },
  "2026-W45": { label: "Minggu 45 (02–08 Nov 2026)", monthKey: "2026-11" },
  "2026-W46": { label: "Minggu 46 (09–10 Nov 2026)", monthKey: "2026-11" },
};

const MONTH_LABELS: Record<string, string> = {
  "2026-11": "November 2026",
  "2026-10": "Oktober 2026",
  "2026-09": "September 2026",
};

export function validatePublicDateRange(
  startDate: string,
  endDate: string,
): { valid: boolean; error: string | null } {
  if (!startDate || !endDate) {
    return { valid: false, error: "Tanggal awal dan tanggal akhir harus diisi" };
  }
  if (endDate < startDate) {
    return {
      valid: false,
      error: "Tanggal akhir tidak boleh lebih awal daripada tanggal awal",
    };
  }
  return { valid: true, error: null };
}

export function getPublicDashboardOptions(): PublicDashboardOptions {
  const availableDates = Array.from(
    new Set(mockDailyOperationalData.map((d) => d.tanggal)),
  ).sort();

  const availableWeeks = Array.from(
    new Set(mockDailyOperationalData.map((d) => d.weekKey)),
  )
    .sort()
    .map((key) => ({
      key,
      label: WEEK_LABELS[key]?.label ?? key,
    }));

  const availableMonths = Array.from(
    new Set(mockPublicRtData.map((d) => d.periode)),
  )
    .sort()
    .reverse()
    .map((key) => ({
      key,
      label: MONTH_LABELS[key] ?? key,
    }));

  const availableRws = Array.from(new Set(mockPublicRtData.map((d) => d.rw))).sort(
    (a, b) => a.localeCompare(b),
  );

  const rtsByRw: Record<string, string[]> = {};
  for (const rw of availableRws) {
    rtsByRw[rw] = Array.from(
      new Set(mockPublicRtData.filter((d) => d.rw === rw).map((d) => d.rt)),
    ).sort((a, b) => a.localeCompare(b));
  }

  return {
    availableDates,
    availableWeeks,
    availableMonths,
    availableRws,
    rtsByRw,
  };
}

function calcPercentage(num: number, den: number): number | null {
  if (den <= 0) return null; // BR-07: penyebut nol menghasilkan null
  return (num / den) * 100;
}

function aggregateParticipation(
  rows: PublicRtItem[],
): PublicParticipationIndicators {
  let rMemNum = 0;
  let rMemDen = 0;
  let rOlhNum = 0;
  let rOlhDen = 0;
  let kMemNum = 0;
  let kMemDen = 0;
  let kOlhNum = 0;
  let kOlhDen = 0;
  let wMemNum = 0;
  let wMemDen = 0;
  let wOlhNum = 0;
  let wOlhDen = 0;

  for (const item of rows) {
    if (item.totalRumah !== null && item.totalRumah > 0) {
      rMemDen += item.totalRumah;
      rMemNum += item.rumahMemilah ?? 0;
      rOlhDen += item.totalRumah;
      rOlhNum += item.rumahMengolah ?? 0;
    }
    if (item.totalKk !== null && item.totalKk > 0) {
      kMemDen += item.totalKk;
      kMemNum += item.kkMemilah ?? 0;
      kOlhDen += item.totalKk;
      kOlhNum += item.kkMengolah ?? 0;
    }
    if (item.totalWarga !== null && item.totalWarga > 0) {
      wMemDen += item.totalWarga;
      wMemNum += item.wargaMemilah ?? 0;
      wOlhDen += item.totalWarga;
      wOlhNum += item.wargaMengolah ?? 0;
    }
  }

  const build = (num: number, den: number): AggregatedIndicator => ({
    numerator: num,
    denominator: den,
    percentage: calcPercentage(num, den),
  });

  return {
    rumahMemilah: build(rMemNum, rMemDen),
    rumahMengolah: build(rOlhNum, rOlhDen),
    kkMemilah: build(kMemNum, kMemDen),
    kkMengolah: build(kOlhNum, kOlhDen),
    wargaMemilah: build(wMemNum, wMemDen),
    wargaMengolah: build(wOlhNum, wOlhDen),
  };
}

function formatShortDateId(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agt",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const monthIdx = Number(parts[1]) - 1;
  return `${parts[2]} ${months[monthIdx] ?? parts[1]} ${parts[0]}`;
}

function resolveTargetMonths(filter: PublicFilterState): string[] {
  if (filter.periodMode === "bulanan") {
    return [filter.selectedMonth];
  }
  if (filter.periodMode === "harian") {
    return filter.selectedDate ? [filter.selectedDate.slice(0, 7)] : [];
  }
  if (filter.periodMode === "mingguan") {
    const info = WEEK_LABELS[filter.selectedWeek];
    return info ? [info.monthKey] : [];
  }
  // Mode kustom: ekstrak rentang bulan YYYY-MM
  const startMonth = filter.startDate.slice(0, 7);
  const endMonth = filter.endDate.slice(0, 7);
  if (startMonth === endMonth) return [startMonth];
  return Array.from(new Set([startMonth, endMonth]));
}

function buildPeriodLabel(filter: PublicFilterState): string {
  if (filter.periodMode === "harian") {
    return `${formatShortDateId(filter.selectedDate)} (WIB)`;
  }
  if (filter.periodMode === "mingguan") {
    return WEEK_LABELS[filter.selectedWeek]?.label ?? filter.selectedWeek;
  }
  if (filter.periodMode === "bulanan") {
    return MONTH_LABELS[filter.selectedMonth] ?? filter.selectedMonth;
  }
  return `${formatShortDateId(filter.startDate)} – ${formatShortDateId(filter.endDate)} (WIB)`;
}

function matchesWilayah(
  row: { rw: string; rt: string },
  filter: PublicFilterState,
): boolean {
  if (filter.rw !== "all" && row.rw !== filter.rw) return false;
  if (filter.rt !== "all" && row.rt !== filter.rt) return false;
  return true;
}

function aggregateMethodsFromDaily(
  dailyRows: PublicDailyOperationalItem[],
): ProcessingMethodMetric[] {
  const map = new Map<string, ProcessingMethodMetric>();
  for (const row of dailyRows) {
    for (const m of row.metodePengolahan) {
      const prev = map.get(m.method) ?? {
        method: m.method,
        weightKg: 0,
        requestCount: 0,
      };
      prev.weightKg += m.weightKg;
      prev.requestCount += m.requestCount;
      map.set(m.method, prev);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.weightKg - a.weightKg);
}

function aggregateMethodsFromMonthly(
  organikKg: number,
  nonOrganikKg: number,
  processedRequests: number,
): ProcessingMethodMetric[] {
  if (organikKg + nonOrganikKg <= 0 && processedRequests <= 0) return [];
  const komposKg = Math.round(organikKg * 0.65);
  const maggotKg = Math.max(0, organikKg - komposKg);
  const daurUlangKg = Math.round(nonOrganikKg * 0.72);
  const pencacahanKg = Math.max(0, nonOrganikKg - daurUlangKg);

  const komposReq = Math.round(processedRequests * 0.42);
  const maggotReq = Math.round(processedRequests * 0.24);
  const daurUlangReq = Math.round(processedRequests * 0.22);
  const pencacahanReq = Math.max(
    0,
    processedRequests - komposReq - maggotReq - daurUlangReq,
  );

  return [
    { method: "Pengomposan", weightKg: komposKg, requestCount: komposReq },
    { method: "Daur Ulang Terpilah", weightKg: daurUlangKg, requestCount: daurUlangReq },
    { method: "Budidaya Maggot (BSF)", weightKg: maggotKg, requestCount: maggotReq },
    { method: "Pencacahan / Olah Lanjut", weightKg: pencacahanKg, requestCount: pencacahanReq },
  ].sort((a, b) => b.weightKg - a.weightKg);
}

// Fungsi layanan data publik terpusat (FR-11: hanya mengekspos field agregat aman)
export function queryPublicDashboardData(
  filter: PublicFilterState,
): PublicDashboardViewModel {
  const scopeLabel =
    filter.rw === "all"
      ? "Kelurahan Gempolsari"
      : filter.rt === "all"
        ? filter.rw
        : `${filter.rw} · ${filter.rt}`;

  const periodLabel = buildPeriodLabel(filter);
  const targetMonths = resolveTargetMonths(filter);

  // 1. Demografi & Partisipasi (berbasis periode survei bulanan + wilayah)
  const latestDemoMonth = targetMonths[targetMonths.length - 1] ?? "";
  const demoRows = mockPublicRtData.filter(
    (row) => row.periode === latestDemoMonth && matchesWilayah(row, filter),
  );
  const demografiAvailable = demoRows.length > 0;

  let totalRumah = 0;
  let totalKk = 0;
  let totalWarga = 0;
  for (const row of demoRows) {
    totalRumah += row.totalRumah ?? 0;
    totalKk += row.totalKk ?? 0;
    totalWarga += row.totalWarga ?? 0;
  }

  const indicators = aggregateParticipation(demoRows);

  // 2. Operasional Gempolin
  const useDailyGranularity =
    filter.periodMode === "harian" ||
    filter.periodMode === "mingguan" ||
    filter.periodMode === "kustom";

  let gempolinAvailable = false;
  let totalRequests: number | null = null;
  let verifiedWeightKg: number | null = null;
  let processedRequests: number | null = null;
  let organikKg: number | null = null;
  let nonOrganikKg: number | null = null;
  let metodeBreakdown: ProcessingMethodMetric[] = [];
  let rtBreakdown: RtWasteBreakdownItem[] = [];
  let trendPoints: PublicTrendPoint[] = [];

  if (useDailyGranularity) {
    const dailyRows = mockDailyOperationalData.filter((row) => {
      if (!matchesWilayah(row, filter)) return false;
      if (filter.periodMode === "harian") return row.tanggal === filter.selectedDate;
      if (filter.periodMode === "mingguan") return row.weekKey === filter.selectedWeek;
      return row.tanggal >= filter.startDate && row.tanggal <= filter.endDate;
    });

    if (dailyRows.length > 0) {
      gempolinAvailable = true;
      let req = 0;
      let verKg = 0;
      let procReq = 0;
      let org = 0;
      let nonOrg = 0;

      const rtMap = new Map<string, RtWasteBreakdownItem>();
      const dayMap = new Map<string, PublicTrendPoint>();

      for (const item of dailyRows) {
        req += item.gempolinRequests;
        verKg += item.gempolinVerifiedKg;
        procReq += item.gempolinProcessedRequests;
        org += item.sampahOrganikKg;
        nonOrg += item.sampahNonOrganikKg;

        const rtKey = `${item.rw}-${item.rt}`;
        const prevRt = rtMap.get(rtKey) ?? {
          id: rtKey,
          rw: item.rw,
          rt: item.rt,
          verifiedKg: 0,
          requestCount: 0,
        };
        prevRt.verifiedKg += item.gempolinVerifiedKg;
        prevRt.requestCount += item.gempolinRequests;
        rtMap.set(rtKey, prevRt);

        const prevDay = dayMap.get(item.tanggal) ?? {
          key: item.tanggal,
          label: formatShortDateId(item.tanggal).slice(0, 6),
          verifiedKg: 0,
          requestCount: 0,
          processedRequests: 0,
        };
        prevDay.verifiedKg += item.gempolinVerifiedKg;
        prevDay.requestCount += item.gempolinRequests;
        prevDay.processedRequests += item.gempolinProcessedRequests;
        dayMap.set(item.tanggal, prevDay);
      }

      totalRequests = req;
      verifiedWeightKg = verKg;
      processedRequests = procReq;
      organikKg = org;
      nonOrganikKg = nonOrg;
      metodeBreakdown = aggregateMethodsFromDaily(dailyRows);
      rtBreakdown = Array.from(rtMap.values());
      trendPoints = Array.from(dayMap.values()).sort((a, b) =>
        a.key.localeCompare(b.key),
      );
    }
  } else {
    // Mode Bulanan
    const monthlyRtRows = mockPublicRtData.filter(
      (row) => row.periode === filter.selectedMonth && matchesWilayah(row, filter),
    );

    if (monthlyRtRows.length > 0) {
      gempolinAvailable = true;
      let req = 0;
      let verKg = 0;
      let procReq = 0;
      let org = 0;
      let nonOrg = 0;

      for (const item of monthlyRtRows) {
        req += item.gempolinRequests ?? 0;
        verKg += item.gempolinVerifiedKg ?? 0;
        procReq += item.gempolinProcessedRequests ?? 0;
        org += item.sampahOrganikKg ?? 0;
        nonOrg += item.sampahNonOrganikKg ?? 0;
      }

      totalRequests = req;
      verifiedWeightKg = verKg;
      processedRequests = procReq;
      organikKg = org;
      nonOrganikKg = nonOrg;
      metodeBreakdown = aggregateMethodsFromMonthly(org, nonOrg, procReq);
      rtBreakdown = monthlyRtRows.map((item) => ({
        id: item.id,
        rw: item.rw,
        rt: item.rt,
        verifiedKg: item.gempolinVerifiedKg ?? 0,
        requestCount: item.gempolinRequests ?? 0,
      }));

      // Hitung proporsi wilayah terhadap kelurahan untuk grafik tren 6 bulan
      const allKelurahanMonth = mockPublicRtData.filter(
        (row) => row.periode === filter.selectedMonth,
      );
      const kelKg =
        allKelurahanMonth.reduce((sum, r) => sum + (r.gempolinVerifiedKg ?? 0), 0) || 1;
      const kelReq =
        allKelurahanMonth.reduce((sum, r) => sum + (r.gempolinRequests ?? 0), 0) || 1;
      const kelProc =
        allKelurahanMonth.reduce(
          (sum, r) => sum + (r.gempolinProcessedRequests ?? 0),
          0,
        ) || 1;

      const ratioKg = filter.rw === "all" ? 1 : verKg / kelKg;
      const ratioReq = filter.rw === "all" ? 1 : req / kelReq;
      const ratioProc = filter.rw === "all" ? 1 : procReq / kelProc;

      const endIdx = mockMonthlyTrends.findIndex(
        (t) => t.periodeKey === filter.selectedMonth,
      );
      const slicedTrends =
        endIdx >= 0
          ? mockMonthlyTrends.slice(Math.max(0, endIdx - 5), endIdx + 1)
          : mockMonthlyTrends.slice(-6);

      trendPoints = slicedTrends.map((t) => ({
        key: t.periodeKey,
        label: t.label,
        verifiedKg: Math.round(t.gempolinVerifiedKg * ratioKg),
        requestCount: Math.round(t.gempolinRequests * ratioReq),
        processedRequests: Math.round(t.gempolinProcessedRequests * ratioProc),
      }));
    }
  }

  const hasAnyData = demografiAvailable || gempolinAvailable;

  return {
    scopeLabel,
    periodLabel,
    hasAnyData,
    demografi: {
      available: demografiAvailable,
      meta: {
        periodLabel: demografiAvailable
          ? (MONTH_LABELS[latestDemoMonth] ?? latestDemoMonth)
          : periodLabel,
        lastUpdatedWib: publicGroupMeta.demografi.lastUpdatedWib,
        isStale: publicGroupMeta.demografi.isStale,
      },
      totalRumah: demografiAvailable ? totalRumah : null,
      totalKk: demografiAvailable ? totalKk : null,
      totalWarga: demografiAvailable ? totalWarga : null,
      indicators,
    },
    gempolin: {
      available: gempolinAvailable,
      meta: {
        periodLabel,
        lastUpdatedWib: publicGroupMeta.gempolin.lastUpdatedWib,
        isStale: publicGroupMeta.gempolin.isStale,
      },
      totalRequests,
      verifiedWeightKg,
      processedRequests,
      organikKg,
      nonOrganikKg,
      metodeBreakdown,
      rtBreakdown,
      trendPoints,
    },
  };
}
