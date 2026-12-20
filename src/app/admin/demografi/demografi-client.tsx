"use client";

import SpatialDrawer from "@/app/peta-partisipasi/components/spatial-drawer";
import SpatialLegend from "@/app/peta-partisipasi/components/spatial-legend";
import SpatialMapCanvas from "@/app/peta-partisipasi/components/spatial-map-canvas";
import type { SelectedRtInfo } from "@/app/peta-partisipasi/components/spatial-map-inner";
import DemografiFilterBar from "@/components/shared/demografi-filter-bar";
import DemografiHierarchyTable from "@/components/shared/demografi-hierarchy-table";
import IndicatorCard from "@/components/shared/indicator-card";
import MetricCard from "@/components/shared/metric-card";
import { Badge } from "@/components/ui/badge";
import { getSpatialParticipationList, type RtFeatureCollection } from "@/lib/spatial-service";
import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { AlertIcon, BoxIcon, UserCircleIcon, UsersIcon } from "@/icons";
import ImportActionBar from "@/components/sinkronisasi/import-action-bar";
import type { SourceStatusItem } from "@/types/sinkronisasi";
import type {
  AktivitasType,
  DemografiDataset,
  ObjekType,
} from "@/types/demografi";
import type { ParticipationIndicatorKey, RtParticipationRecord } from "@/types/spatial";
import { aggregateDemografiMetrics, calculateMetricsRate, formatNumber } from "@/utils";
import React, { useMemo, useState } from "react";
import { z } from "zod";

export interface DemografiClientProps {
  initialData: DemografiDataset;
  records: RtParticipationRecord[];
  geojson: RtFeatureCollection | null;
  demografiSource?: SourceStatusItem;
  completeness?: { completeCount: number; incompleteCount: number; totalCount: number };
}

const OBJEK_DISPLAY_NAMES: Record<ObjekType, string> = {
  rumah: "Rumah",
  kk: "Kepala Keluarga (KK)",
  warga: "Warga (Jiwa)",
};

const DEMOGRAFI_SOURCE: Omit<SourceStatusItem, "periodeLaporan"> = {
  id: "demografi",
  namaSumber: "Data Demografi & 6 Indikator Partisipasi",
  kategori: "Sensus Warga Kelurahan",
  frekuensi: "Bulanan",
  waktuSumber: "-",
  waktuImpor: "-",
  status: "perlu_pembaruan",
  keterangan: "",
};

const ALL_CLASSES = [1, 2, 3, 4, 5];
const legendClassesSchema = z.string().regex(/^[1-5](?:,[1-5]){0,4}$/).catch("");

function parseLegendClasses(value: string | null): number[] {
  const selected = legendClassesSchema.parse(value).split(",").map(Number);
  const classes = ALL_CLASSES.filter((classNum) => selected.includes(classNum));
  return classes.length > 0 ? classes : ALL_CLASSES;
}

function setDemografiFilter(key: string, value: string | null) {
  const url = new URL(window.location.href);
  if (!value || value === "all") {
    url.searchParams.delete(key);
  } else {
    url.searchParams.set(key, value);
  }

  // Pertahankan format koma literal untuk parameter kelas saat filter lain berubah.
  url.search = url.search.replace(/([?&]kelas=[^&]*)/, (param) =>
    param.replaceAll("%2C", ","),
  );
  if (url.href !== window.location.href) {
    window.history.pushState(null, "", url);
  }
}

export default function DemografiClient({
  initialData,
  records,
  geojson,
  demografiSource,
  completeness,
}: DemografiClientProps) {
  const { getFilter, resetFilters, isPending } = useDashboardFilters();

  // Membaca nilai filter dari URL (Single Source of Truth)
  const rawObjek = getFilter("objek", "rumah");
  const activeObjek: ObjekType =
    rawObjek === "kk" || rawObjek === "warga" ? rawObjek : "rumah";

  const selectedRw = getFilter("rw", "all");

  const rawView = getFilter("view", "table");
  const activeView: "table" | "map" = rawView === "map" ? "map" : "table";

  const rawAktivitas = getFilter("aktivitas", "memilah");
  const activeAktivitas: AktivitasType =
    rawAktivitas === "mengolah" ? "mengolah" : "memilah";

  const rawClasses = getFilter("kelas");
  const activeClasses = useMemo(() => parseLegendClasses(rawClasses), [rawClasses]);

  // State lokal untuk interaksi peta spasial
  const [selectedRt, setSelectedRt] = useState<SelectedRtInfo | null>(null);

  // Sumber tanpa statistik RT dapat tetap mengirim wilayah dan hitungan mentah.
  const dataRw = useMemo(
    () => records.length > 0 ? initialData.daftarRw.filter((rw) => rw.daftarRt.length > 0) : [],
    [initialData.daftarRw, records.length],
  );
  const summary = dataRw.length > 0 ? initialData.summary : null;

  // Opsi dropdown RW
  const rwOptions = useMemo(() => {
    return dataRw.map((rw) => ({
      value: rw.kodeRw.replace(/\s+/g, "").toLowerCase(),
      label: rw.namaRw,
    }));
  }, [dataRw]);

  // Saring data berdasarkan RW yang dipilih untuk indikator aktif
  const filteredRwList = useMemo(() => {
    if (!selectedRw || selectedRw === "all") {
      return dataRw;
    }
    return dataRw.filter(
      (rw) =>
        rw.kodeRw.replace(/\s+/g, "").toLowerCase() ===
        selectedRw.replace(/\s+/g, "").toLowerCase(),
    );
  }, [dataRw, selectedRw]);

  // Agregasi capaian indikator aktif
  const activeMetrics = useMemo(() => {
    const list = filteredRwList.map((rw) => rw[activeObjek]);
    const metrics = aggregateDemografiMetrics(list);
    return {
      ...metrics,
      rateMemilah: calculateMetricsRate(metrics, "memilah"),
      rateMengolah: calculateMetricsRate(metrics, "mengolah"),
    };
  }, [filteredRwList, activeObjek]);

  // Normalisasi kode RW untuk kueri data spasial (misal: "01" -> "RW 001")
  const normalizedRwForSpatial = useMemo(() => {
    if (!selectedRw || selectedRw === "all") return "all";
    const num = selectedRw.replace(/\D/g, "");
    return num ? `RW ${num.padStart(3, "0")}` : "all";
  }, [selectedRw]);

  // Kunci indikator partisipasi untuk peta (misal: "rumah_memilah", "kk_mengolah")
  const spatialIndicatorKey: ParticipationIndicatorKey =
    `${activeObjek}_${activeAktivitas}` as ParticipationIndicatorKey;

  // Cakupan legenda mengikuti RW, sebelum kelas partisipasi disaring.
  const rwSpatialItems = useMemo(() => {
    return getSpatialParticipationList(records, {
      indicator: spatialIndicatorKey,
      rw: normalizedRwForSpatial,
    });
  }, [records, spatialIndicatorKey, normalizedRwForSpatial]);

  // Rekap jumlah RT per kelas klasifikasi untuk legenda peta
  const countsByClass = useMemo(() => {
    const counts: Record<number | "none", number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      none: 0,
    };
    rwSpatialItems.forEach((item) => {
      if (item.participationClass === null) {
        counts.none += 1;
      } else {
        counts[item.participationClass] =
          (counts[item.participationClass] || 0) + 1;
      }
    });
    return counts;
  }, [rwSpatialItems]);

  const filteredSpatialItems = useMemo(
    () => rwSpatialItems.filter(({ participationClass }) =>
      participationClass === null || activeClasses.includes(participationClass),
    ),
    [rwSpatialItems, activeClasses],
  );

  const handleToggleClass = (classNum: number) => {
    const currentClasses = parseLegendClasses(new URLSearchParams(window.location.search).get("kelas"));
    const nextClasses = currentClasses.includes(classNum)
      ? currentClasses.filter((entry) => entry !== classNum)
      : [...currentClasses, classNum].sort((a, b) => a - b);
    const hasCustomClasses =
      nextClasses.length > 0 && nextClasses.length < ALL_CLASSES.length;
    setDemografiFilter("kelas", hasCustomClasses ? nextClasses.join(",") : null);
  };

  const wilayahLabel =
    selectedRw && selectedRw !== "all"
      ? `Wilayah ${filteredRwList[0]?.namaRw ?? selectedRw.toUpperCase()}`
      : "Seluruh Kelurahan Gempolsari";

  const objekName = OBJEK_DISPLAY_NAMES[activeObjek];
  const source = demografiSource ?? {
    ...DEMOGRAFI_SOURCE,
    periodeLaporan: initialData.label,
  };
  const sourceStatus = source.status === "mutakhir" ? "Aktif" : "Perlu Diperbarui";
  const importSubtitle = [
    `Periode aktif: ${source.periodeLaporan}`,
    demografiSource ? sourceStatus : null,
    `Siklus Pembaruan: ${source.frekuensi} (WIB)`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6">
      <ImportActionBar
        title="Pembaruan Data Demografi"
        defaultSubtitle={importSubtitle}
        buttonLabel="Impor Data Demografi"
        successEntityLabel="Data demografi"
        source={source}
        datasetType="demography_snapshot"
      />

      {completeness && completeness.incompleteCount > 0 ? (
        <Badge variant="light" color="warning" size="sm" className="tabular-nums">
          <AlertIcon aria-hidden="true" />
          Data belum lengkap di {formatNumber(completeness.incompleteCount)} dari{" "}
          {formatNumber(completeness.totalCount)} RT
        </Badge>
      ) : null}

      {/* 3 Kartu Ringkasan Demografi Tingkat Kelurahan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
        <MetricCard
          title="Total Rumah Terdata"
          value={summary?.rumah.terdata ?? null}
          unit="Rumah"
          sublabel={summary ? `Tercatat di ${dataRw.length} RW Kelurahan Gempolsari` : undefined}
          icon={<BoxIcon className="size-5" />}
        />
        <MetricCard
          title="Total Kepala Keluarga (KK)"
          value={summary?.kk.terdata ?? null}
          unit="KK"
          sublabel="Kepala Keluarga terdaftar resmi"
          icon={<UsersIcon className="size-5" />}
        />
        <MetricCard
          title="Total Warga Terdata (Jiwa)"
          value={summary?.warga.terdata ?? null}
          unit="Jiwa"
          sublabel="Penduduk terdata di sistem pilah-olah"
          icon={<UserCircleIcon className="size-5" />}
        />
      </div>

      {/* Bar Filter: Toggle Objek + Dropdown RW + Toggle View Mode */}
      <DemografiFilterBar
        activeObjek={activeObjek}
        selectedRw={selectedRw}
        rwOptions={rwOptions}
        activeView={activeView}
        onObjekChange={(objek) => setDemografiFilter("objek", objek)}
        onRwChange={(rw) => setDemografiFilter("rw", rw)}
        onViewChange={(view) => setDemografiFilter("view", view)}
        onReset={() => resetFilters()}
        isPending={isPending}
      />

      {/* 2 Kartu Indikator Partisipasi Berdasarkan Objek Aktif */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            Capaian Indikator Partisipasi {objekName} ({wilayahLabel})
          </h3>
          <span className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
            Periode: {initialData.label}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
          <IndicatorCard
            label={`Tingkat ${objekName} Memilah`}
            numerator={activeMetrics.memilah}
            denominator={activeMetrics.terdata}
            percentage={activeMetrics.rateMemilah}
            activity="memilah"
            objectType={activeObjek}
            sublabel="Memilah sampah organik dan anorganik dari sumber"
          />
          <IndicatorCard
            label={`Tingkat ${objekName} Mengolah`}
            numerator={activeMetrics.mengolah}
            denominator={activeMetrics.terdata}
            percentage={activeMetrics.rateMengolah}
            activity="mengolah"
            objectType={activeObjek}
            sublabel="Mengolah sampah mandiri atau melalui bank sampah"
          />
        </div>
      </div>

      {/* Konten Dinamis: Peta Interaktif ATAU Tabel Data Hierarkis */}
      {activeView === "map" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Header Card Peta */}
          <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-gray-800">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                Peta Sebaran Partisipasi Spasial (RT & RW)
              </h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Visualisasi geografis sebaran tingkat partisipasi {objekName} ({activeAktivitas === "memilah" ? "Memilah" : "Mengolah"}) per-wilayah RT.
              </p>
            </div>

            {/* Sub-kontrol Aktivitas */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Aktivitas:
              </span>
              <div className="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                <button
                  type="button"
                  aria-pressed={activeAktivitas === "memilah"}
                  onClick={() => setDemografiFilter("aktivitas", "memilah")}
                  disabled={isPending}
                  className={`min-h-10 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeAktivitas === "memilah"
                      ? "bg-brand-700 text-white shadow-xs dark:bg-brand-700"
                      : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                  }`}
                >
                  Memilah Sampah
                </button>
                <button
                  type="button"
                  aria-pressed={activeAktivitas === "mengolah"}
                  onClick={() => setDemografiFilter("aktivitas", "mengolah")}
                  disabled={isPending}
                  className={`min-h-10 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeAktivitas === "mengolah"
                      ? "bg-brand-700 text-white shadow-xs dark:bg-brand-700"
                      : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                  }`}
                >
                  Mengolah Sampah
                </button>
              </div>
            </div>
          </div>

          {/* Body Card: Kanvas Peta + Legenda Mengambang */}
          <div className="p-4 sm:p-5">
            <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-900">
              {geojson?.features.length ? (
                <SpatialMapCanvas
                  geojson={geojson}
                  items={filteredSpatialItems}
                  records={records}
                  onSelectRt={(info) => setSelectedRt(info)}
                />
              ) : (
                <p role="status" className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                  Peta wilayah belum tersedia.
                </p>
              )}

              {geojson?.features.length ? (
                <div className="lg:absolute lg:bottom-4 lg:end-4 lg:z-10 lg:max-w-xs">
                  <SpatialLegend
                    activeClasses={activeClasses}
                    onToggleClass={handleToggleClass}
                    countsByClass={countsByClass}
                  />
                </div>
              ) : null}
            </div>
          </div>

          {/* Footer Card */}
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-xs text-gray-500 sm:px-6 dark:border-gray-800 dark:text-gray-400">
            <span className="tabular-nums">
              Menampilkan {geojson?.features.length ? filteredSpatialItems.length : 0} poligon RT ({wilayahLabel})
            </span>
          </div>

          {/* Drawer Detail RT Terpilih */}
          <SpatialDrawer
            records={records}
            rt={selectedRt?.rt ?? null}
            rw={selectedRt?.rw ?? null}
            isOpen={selectedRt !== null}
            onClose={() => setSelectedRt(null)}
          />
        </div>
      ) : (
        <DemografiHierarchyTable
          dataRw={dataRw}
          activeObjek={activeObjek}
          selectedRwFilter={selectedRw}
        />
      )}
    </div>
  );
}
