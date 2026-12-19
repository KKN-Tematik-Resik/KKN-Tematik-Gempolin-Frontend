"use client";

import { useSearchParams } from "@/i18n/navigation";
import type { ParticipationIndicatorKey } from "@/types/spatial";
import {
  ALL_CLASSES,
  getRwList,
  getSpatialParticipationList,
  parseSpatialFilters,
  type RtFeatureCollection,
  type SpatialRecord,
} from "@/lib/spatial-service";
import React, { useCallback, useMemo, useState } from "react";
import SpatialFilterBar from "./spatial-filter-bar";
import SpatialLegend from "./spatial-legend";
import SpatialMapCanvas from "./spatial-map-canvas";
import type { SelectedRtInfo } from "./spatial-map-inner";
import SpatialDrawer from "./spatial-drawer";
import SpatialTableView from "./spatial-table-view";

interface SpatialPageClientProps {
  records: SpatialRecord[];
  geojson: RtFeatureCollection | null;
}

// Seluruh indikator tersedia di klien. Gunakan URL terbaru saat mengetik atau mengubah beberapa filter.
function updateQuery(updates: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(updates)) {
    if (!value || (key === "rw" && value === "all") ||
      (key === "indikator" && value === "rumah_memilah") || (key === "view" && value === "map")) {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, value);
    }
  }
  if ("q" in updates) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

export default function SpatialPageClient({ records, geojson }: SpatialPageClientProps) {
  const searchParams = useSearchParams();
  const { indicator, rw, search, classes: activeClasses } = useMemo(
    () => parseSpatialFilters(searchParams), [searchParams],
  );
  // Tanpa geometri dari backend, tampilan dipaksa ke tabel.
  const view: "map" | "table" =
    !geojson || searchParams.get("view") === "table" ? "table" : "map";

  // State pop-up wilayah RT terpilih
  const [selectedRt, setSelectedRt] = useState<SelectedRtInfo | null>(null);

  const rwList = useMemo(() => getRwList(records), [records]);

  const handleIndicatorChange = (newInd: ParticipationIndicatorKey) => {
    updateQuery({ indikator: newInd });
    setSelectedRt(null);
  };

  const handleRwChange = (newRw: string) => {
    updateQuery({ rw: newRw.replace(/^RW 0?/, "") });
    setSelectedRt(null);
  };

  const handleSearchChange = (val: string) => {
    updateQuery({ q: val, search: null });
  };

  const handleViewChange = (newView: "map" | "table") => {
    updateQuery({ view: newView });
  };

  const handleReset = () => {
    setSelectedRt(null);
    window.history.pushState(null, "", window.location.pathname);
  };

  // Toggle kelas pada legenda
  const handleToggleClass = (classNum: number) => {
    const { classes } = parseSpatialFilters(new URLSearchParams(window.location.search));
    const nextClasses = classes.includes(classNum)
      ? classes.filter((entry) => entry !== classNum)
      : [...classes, classNum].sort((a, b) => a - b);
    // Melepas kelas terakhir mengembalikan semua kelas ke kondisi aktif.
    const hasCustomClasses = nextClasses.length > 0 && nextClasses.length < ALL_CLASSES.length;
    updateQuery({ kelas: hasCustomClasses ? nextClasses.join(",") : null });
  };

  // Hitung legenda dalam cakupan pencarian dan RW sebelum menyaring kelas.
  const allIndicatorItems = useMemo(
    () => getSpatialParticipationList(records, { indicator, rw, search }),
    [records, indicator, rw, search],
  );

  // Rekap jumlah RT per kelas untuk disuplai ke legenda
  const countsByClass = useMemo(() => {
    const counts: Record<number | "none", number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      none: 0,
    };
    allIndicatorItems.forEach((item) => {
      if (item.participationClass === null) {
        counts.none += 1;
      } else {
        counts[item.participationClass] =
          (counts[item.participationClass] || 0) + 1;
      }
    });
    return counts;
  }, [allIndicatorItems]);

  // Data terfilter sesuai parameter aktif
  const filteredItems = useMemo(
    () => allIndicatorItems.filter(({ participationClass }) =>
      participationClass === null || activeClasses.includes(participationClass),
    ),
    [allIndicatorItems, activeClasses],
  );

  // Callback saat RT diklik di peta atau tombol tabel
  const handleSelectRtFromMap = useCallback((info: SelectedRtInfo) => {
    setSelectedRt(info);
  }, []);

  const handleSelectRtFromTable = useCallback(
    (targetRt: string, targetRw: string) => {
      const found = allIndicatorItems.find(
        (item) => item.rt === targetRt && item.rw === targetRw,
      );
      if (found) {
        setSelectedRt({
          rt: found.rt,
          rw: found.rw,
          percentage: found.percentage,
          numerator: found.numerator,
          denominator: found.denominator,
          statusLabel: found.statusLabel,
          // shortcut: flyTo tidak dipakai dari tabel; gunakan pusat kelurahan sebagai placeholder
          lngLat: [107.55331, -6.93225],
        });
        // Beralih ke tampilan peta jika pengguna berada di tampilan tabel
        if (view === "table" && geojson) {
          updateQuery({ view: "map" });
        }
      }
    },
    [allIndicatorItems, view, geojson],
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header Halaman Spasial */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl dark:text-white">
          Peta Partisipasi Spasial
        </h1>
        <p className="text-sm font-medium text-pretty text-gray-600 tabular-nums sm:text-base dark:text-gray-400">
          Partisipasi pemilahan dan pengolahan sampah di Kelurahan Gempolsari.
          {" "}{filteredItems.length} dari {records.length} RT ditampilkan.
        </p>
      </div>

      {/* Bilah Kontrol Terpadu */}
      <SpatialFilterBar
        indicator={indicator}
        rw={rw}
        rwList={rwList}
        search={search}
        view={view}
        mapDisabled={!geojson}
        onIndicatorChange={handleIndicatorChange}
        onRwChange={handleRwChange}
        onSearchChange={handleSearchChange}
        onViewChange={handleViewChange}
        onReset={handleReset}
      />

      {records.length === 0 || !geojson ? (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
        >
          {records.length === 0 ? "Data tidak tersedia" :
            "Peta wilayah belum tersedia. Data ditampilkan dalam bentuk tabel."}
        </p>
      ) : null}

      {/* Konten Utama: Peta atau Tabel */}
      {records.length === 0 ? null : view === "map" && geojson ? (
        <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
          {/* Kanvas Peta MapLibre */}
          <SpatialMapCanvas
            geojson={geojson}
            items={filteredItems}
            activeClasses={activeClasses}
            onSelectRt={handleSelectRtFromMap}
          />

          {/* Legenda Mengambang (Desktop: Kanan Bawah) */}
          <div className="pointer-events-auto absolute bottom-4 end-4 z-10 max-w-xs">
            <SpatialLegend
              activeClasses={activeClasses}
              onToggleClass={handleToggleClass}
              countsByClass={countsByClass}
            />
          </div>
        </div>
      ) : (
        /* Mode Fallback Tabel Spasial */
        <SpatialTableView
          key={searchParams.toString()}
          items={filteredItems}
          onSelectRt={handleSelectRtFromTable}
        />
      )}

      {/* Side Drawer Rapor Lengkap RT (Demografi & 6 Indikator) */}
      <SpatialDrawer
        records={records}
        rt={selectedRt?.rt ?? null}
        rw={selectedRt?.rw ?? null}
        isOpen={selectedRt !== null}
        onClose={() => setSelectedRt(null)}
      />
    </div>
  );
}
