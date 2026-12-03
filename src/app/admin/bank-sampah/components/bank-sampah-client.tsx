"use client";

import ComponentCard from "@/components/common/component-card";
import MetricCard from "@/components/shared/metric-card";
import ImportActionBar from "@/components/sinkronisasi/import-action-bar";
import type { ImportPreviewData } from "@/components/sinkronisasi/import-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BANK_SAMPAH_GROUP_LABELS,
  resolveBankSampahPeriod,
} from "@/data/mock/bank-sampah-data";
import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { ArchiveIcon, CalendarIcon, FilterIcon, TaskIcon } from "@/icons";
import type { BankSampahDataset } from "@/types/bank-sampah";
import type { SourceStatusItem } from "@/types/sinkronisasi";
import { calculateDelta, formatNumber, formatWeightKg } from "@/utils";
import { useMemo } from "react";
import CategoryTable from "./category-table";
import DisclaimerBanner from "./disclaimer-banner";
import MonthlyBarChart from "./monthly-bar-chart";
import SourceStatusCard from "./source-status-card";

export interface BankSampahClientProps {
  dataset: BankSampahDataset;
}

export default function BankSampahClient({ dataset }: BankSampahClientProps) {
  const { getFilter, setFilters, resetFilters, isPending } =
    useDashboardFilters();

  const periodeParam = getFilter("periode", dataset.defaultPeriode);
  const activePeriod = useMemo(
    () => resolveBankSampahPeriod(dataset, periodeParam),
    [dataset, periodeParam],
  );

  // Urutkan periode terbaru di bagian atas dropdown
  const periodOptions = useMemo(
    () =>
      [...dataset.daftarPeriode].reverse().map((item) => ({
        value: item.periode,
        label: item.label,
      })),
    [dataset.daftarPeriode],
  );

  const sourceForImport = useMemo<SourceStatusItem>(
    () => ({
      id: "src-bank-sampah",
      namaSumber: activePeriod.sumber.namaSumber,
      kategori: "Rekap Penimbangan Agregat (Non-Finansial)",
      frekuensi: "Bulanan",
      periodeLaporan: activePeriod.sumber.periodeData,
      waktuSumber: activePeriod.sumber.waktuSumberWib,
      waktuImpor: activePeriod.sumber.waktuImporWib,
      status: activePeriod.sumber.status,
      keterangan: activePeriod.sumber.catatanStatus,
      href: "/admin/bank-sampah",
    }),
    [activePeriod.sumber],
  );

  // Pratinjau impor strictly agregat kategori (BR-01 & BR-09: nol PII, nol nilai rupiah/saldo)
  const importPreview = useMemo<ImportPreviewData>(
    () => ({
      columns: [
        { key: "kode", label: "Kode", align: "start" },
        { key: "kategori", label: "Kategori Sampah", align: "start" },
        { key: "kelompok", label: "Kelompok", align: "start" },
        { key: "berat", label: "Berat (kg)", align: "end" },
        { key: "setoran", label: "Frekuensi Setoran", align: "end" },
      ],
      rows: activePeriod.kategori.slice(0, 6).map((item) => ({
        id: item.id,
        kode: item.kode,
        kategori: item.namaKategori,
        kelompok: BANK_SAMPAH_GROUP_LABELS[item.kelompok],
        berat: formatWeightKg(item.beratKg),
        setoran:
          item.jumlahSetoran !== null
            ? formatNumber(item.jumlahSetoran)
            : "Data tidak tersedia",
      })),
      totalRows: activePeriod.kategori.length,
    }),
    [activePeriod.kategori],
  );

  const weightTrend = useMemo(() => {
    if (
      activePeriod.totalBeratKg === null ||
      activePeriod.previousTotalBeratKg === null
    ) {
      return undefined;
    }
    const delta = calculateDelta(
      activePeriod.totalBeratKg,
      activePeriod.previousTotalBeratKg,
    );
    return {
      percentage: delta.percentage,
      isPositive: delta.absolute >= 0,
      comparisonLabel: "vs bulan lalu",
    };
  }, [activePeriod.totalBeratKg, activePeriod.previousTotalBeratKg]);

  const depositTrend = useMemo(() => {
    if (
      activePeriod.totalSetoran === null ||
      activePeriod.previousTotalSetoran === null
    ) {
      return undefined;
    }
    const delta = calculateDelta(
      activePeriod.totalSetoran,
      activePeriod.previousTotalSetoran,
    );
    const unitInfo =
      activePeriod.jumlahUnitAktif !== null
        ? ` · ${formatNumber(activePeriod.jumlahUnitAktif)} unit aktif`
        : "";
    return {
      percentage: delta.percentage,
      isPositive: delta.absolute >= 0,
      comparisonLabel: `vs bulan lalu${unitInfo}`,
    };
  }, [
    activePeriod.totalSetoran,
    activePeriod.previousTotalSetoran,
    activePeriod.jumlahUnitAktif,
  ]);

  const depositFallbackSublabel =
    activePeriod.jumlahUnitAktif !== null
      ? `Agregat dari ${formatNumber(activePeriod.jumlahUnitAktif)} unit bank sampah aktif`
      : "Agregat penyetoran tanpa data identitas warga";

  const isFilteredPeriod = activePeriod.periode !== dataset.defaultPeriode;

  return (
    <div className="space-y-6">
      {/* 1. Bar Impor Berkas Excel Rekap Bank Sampah */}
      <ImportActionBar
        title="Pembaruan Data Bank Sampah"
        defaultSubtitle={`Periode aktif: ${activePeriod.label} · Siklus Pembaruan: Bulanan (WIB)`}
        buttonLabel="Impor Data Bank Sampah"
        successEntityLabel="Data Bank Sampah"
        rowUnit="kategori sampah"
        source={sourceForImport}
        preview={importPreview}
      />

      {/* 2. Banner Disclaimer Permanen (BR-09 & FR-54) */}
      <DisclaimerBanner />

      {/* 3. Bar Filter Periode Berbasis URL (?periode=YYYY-MM) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
          <CalendarIcon className="size-4.5 shrink-0 text-brand-600 dark:text-brand-400" />
          <span>Periode Laporan</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full min-w-48 sm:w-56">
            <Select
              items={periodOptions}
              value={activePeriod.periode}
              onValueChange={(value) => {
                if (typeof value === "string" && value.length > 0) {
                  setFilters({ periode: value });
                }
              }}
              disabled={isPending}
            >
              <SelectTrigger size="sm" aria-label="Pilih periode laporan">
                <SelectValue placeholder="Pilih periode" />
              </SelectTrigger>
              <SelectContent>
                {periodOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isFilteredPeriod ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => resetFilters()}
              disabled={isPending}
              className="gap-1.5 text-xs"
            >
              <FilterIcon className="size-3.5" />
              <span>Atur Ulang</span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* 4. Grid 3 Kartu Ringkasan KPI & Status Sumber */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <MetricCard
          title="Total Sampah Terpilah"
          value={activePeriod.totalBeratKg}
          unit="kg"
          sublabel="Total berat terpilah pada periode terpilih"
          trend={weightTrend}
          icon={
            <ArchiveIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
        />

        <MetricCard
          title="Aktivitas Penyetoran Agregat"
          value={activePeriod.totalSetoran}
          unit="setoran"
          sublabel={depositFallbackSublabel}
          trend={depositTrend}
          icon={
            <TaskIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
        />

        <SourceStatusCard meta={activePeriod.sumber} />
      </div>

      {/* 5. Grafik Batang Tren Bulanan (6 Bulan Terakhir) */}
      <ComponentCard
        title="Tren Bulanan Tonase Bank Sampah"
        desc="Akumulasi berat sampah terpilah (kg) dari berkas rekap dan API timbangan selama 6 bulan terakhir"
      >
        <MonthlyBarChart
          data={dataset.trenBulanan}
          activePeriode={activePeriod.periode}
        />
      </ComponentCard>

      {/* 6. Tabel Rincian Kategori Sampah Terpilah */}
      <ComponentCard
        title="Rincian Kategori Sampah Terpilah"
        desc="Distribusi berat (kg), porsi persentase, dan frekuensi penyetoran agregat per kategori tanpa data keuangan maupun identitas nasabah"
      >
        <CategoryTable
          items={activePeriod.kategori}
          periodeLabel={activePeriod.label}
        />
      </ComponentCard>
    </div>
  );
}
