# Informasi Bank Sampah (A-05 / FS-06) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun ulang halaman Informasi Bank Sampah (`/admin/bank-sampah`, FS-06 / A-05) secara agregat baca-saja beserta komponen modular, data mock + unit test, dan mengembalikan tautan menunya di sidebar Admin Kelurahan.

**Architecture:** `src/app/admin/bank-sampah/page.tsx` adalah Next.js Server Component yang memuat dataset mock modular (`src/data/mock/bank-sampah-data.ts`) lalu meneruskannya ke client orchestrator `src/components/bank-sampah/index.tsx` di dalam `<Suspense>`. Filter periode disimpan di URL (`?periode=YYYY-MM`) via `useDashboardFilters`, grafik batang bulanan dimuat dinamis (`ssr: false`) via `react-apexcharts`, dan tabel kategori memakai paginasi standar `@/components/ui/pagination` dengan state halaman diturunkan aman tanpa `useEffect`.

**Tech Stack:** Next.js 16 (App Router) · React 19 · TypeScript (Strict, Zero `any`) · Tailwind CSS v4 · Base UI (`@/components/ui/*`) · ApexCharts (`react-apexcharts`) · `node:test` (`--experimental-strip-types --loader ./tests/loader.mjs`)

**Spec:** [docs/superpowers/specs/2026-12-04-bank-sampah-design.md](../specs/2026-12-04-bank-sampah-design.md)

## Global Constraints

- **BR-01 (Strict Privasi):** Dilarang menampilkan nama nasabah/warga, NIK, nomor rekening, nomor rumah, atau alamat detail hunian di seluruh antarmuka, pratinjau impor, maupun data mock.
- **BR-07 (Nol Nyata vs Kosong):** Nilai `null` wajib menampilkan badge `"Data tidak tersedia"`, sedangkan berat `0` nyata wajib tetap ditampilkan `"0 kg"`. Penyebut `<= 0` menghasilkan `null` (bukan `0%` atau `NaN`).
- **BR-09 & FR-56 (Tanpa Transaksi Keuangan):** Dilarang menampilkan atau mengelola harga beli, rupiah, setor/tarik tunai, atau saldo nasabah.
- **FR-54 (Tanpa Kontrol IoT):** Dilarang membuat kontrol, tombol perintah, atau kalibrasi ke perangkat keras/sensor timbangan IoT; integrasi bersifat baca-saja pasif (angka `kg` via file/API).
- **BR-11 (Pemisahan 3 Waktu):** Status sumber wajib menampilkan **Periode Data**, **Waktu Sumber Lapangan / IoT (WIB)**, dan **Waktu Impor Sistem (WIB)** secara terpisah.
- **Standar Kode `AGENTS.md`:** `page.tsx` wajib Server Component (tanpa `"use client"`), Zero `any`, komponen daun saja yang memakai `"use client"`, dilarang komponen bersarang (`function Child()` di dalam komponen), dynamic import + skeleton untuk `react-apexcharts`, ikon hanya dari `@/icons` (tanpa `<svg>` inline), navigasi hanya dari `@/i18n/navigation`, logical properties (`ms/me/ps/pe/start/end`), kelas `tabular-nums` pada seluruh angka/persentase/berat, dukungan Light & Dark Mode (`dark:`), dan nama berkas kebab-case dengan `export default function`.
- **Verifikasi & Larangan Build:** Dilarang menjalankan `npm run build` / `next build`. Verifikasi wajib menggunakan `node --experimental-strip-types --loader ./tests/loader.mjs --test ...`, `npm run lint`, dan `npx tsc --noEmit`.

## Review Focus

1. **Query `?periode=` tidak valid atau di luar rentang** (mis. `?periode=2099-99` atau kosong) — `resolveBankSampahPeriod` wajib fallback ke `defaultPeriode` (`"2026-11"`) tanpa `undefined` atau crash.
2. **Berat `0 kg` nyata vs `null` (`BR-07`) dan total berat `<= 0`** — `0` wajib ikut terhitung & tampil `"0 kg"`, `null` wajib tampil `"Data tidak tersedia"`, dan `calculateCategoryShare` wajib mengembalikan `null` saat `beratKg === null` atau `totalBeratKg <= 0`.
3. **Pergantian filter kelompok kategori saat pengguna berada di halaman 2** — `clampPaginationPage` wajib menjepit halaman aktif ke `1..totalPages` secara derivatif saat render sehingga tabel tidak pernah menampilkan halaman kosong.
4. **Kepatuhan `BR-09` & `BR-01` pada data mock & pratinjau impor** — Tidak boleh ada properti finansial (`saldo`, `harga`, `rupiah`, `nominal`) atau PII warga (`namaWarga`, `alamat`, `rekening`, `nik`) pada dataset mock maupun baris pratinjau.
5. **Batas SSR & ESLint (`page.tsx` Server Component + ApexCharts dynamic import)** — `src/app/admin/bank-sampah/page.tsx` bebas `"use client"`, dan `monthly-bar-chart.tsx` memuat `react-apexcharts` via `dynamic(..., { ssr: false })` dengan fallback skeleton.

---

## File Structure

- `src/types/bank-sampah.ts` — Kontrak tipe TypeScript strict untuk kategori, periode, tren bulanan, dan status sumber Bank Sampah.
- `src/data/mock/bank-sampah-data.ts` — Helper kalkulasi murni (`resolveBankSampahPeriod`, `calculateBankSampahCategoryTotal`, `calculateCategoryShare`, `clampPaginationPage`) dan dataset mock 6 bulan × 12 kategori.
- `src/data/mock/bank-sampah-data.test.mjs` — Unit test untuk helper kalkulasi, konsistensi dataset, `BR-07`, fallback periode, clamp paginasi, serta audit larangan field finansial/PII (`BR-01`, `BR-09`).
- `src/components/bank-sampah/disclaimer-banner.tsx` — Banner peringatan permanen `BR-09`/`FR-56` & `FR-54`.
- `src/components/bank-sampah/source-status-card.tsx` — Kartu KPI ke-3 berisi status kemutakhiran sumber, saluran pasif File/API, dan 3 waktu terpisah `BR-11`.
- `src/components/bank-sampah/monthly-bar-chart.tsx` — Grafik batang bulanan ApexCharts (`ssr: false` + skeleton) untuk tren 6 bulan tonase terpilah.
- `src/components/bank-sampah/category-table.tsx` — Tabel rincian kategori sampah dengan filter kelompok, baris total, dan footer paginasi terpadu (`@/components/ui/pagination`, 10 baris/halaman, dual-mode mobile/desktop).
- `src/components/bank-sampah/index.tsx` — Client orchestrator `BankSampahSection` (ImportActionBar, DisclaimerBanner, filter `?periode=`, 3 kartu KPI, grafik, dan tabel).
- `src/app/admin/bank-sampah/page.tsx` — Halaman Server Component rute `/admin/bank-sampah` dengan metadata, `PageBreadcrumb`, dan `<Suspense>`.
- `src/layout/app-layout/sidebar/data.tsx` — Mengembalikan item navigasi `bankSampah` (`/admin/bank-sampah`) di antara `demografi` dan `sinkronisasi`.

---

### Task 1: Domain Types, Calculation Helpers & Mock Dataset

**Files:**
- Create: `src/types/bank-sampah.ts`
- Create: `src/data/mock/bank-sampah-data.ts`
- Test: `src/data/mock/bank-sampah-data.test.mjs`

**Interfaces:**
- Consumes: none
- Produces:
  - Types in `src/types/bank-sampah.ts`: `BankSampahCategoryGroup`, `BankSampahCategoryItem`, `BankSampahMonthlyPoint`, `BankSampahSourceMeta`, `BankSampahPeriodData`, `BankSampahDataset`
  - Exports in `src/data/mock/bank-sampah-data.ts`:
    - `BANK_SAMPAH_GROUP_LABELS: Record<BankSampahCategoryGroup, string>`
    - `resolveBankSampahPeriod(dataset: BankSampahDataset, periodeParam: string | null | undefined): BankSampahPeriodData`
    - `calculateBankSampahCategoryTotal(items: BankSampahCategoryItem[]): { totalBeratKg: number | null; totalSetoran: number | null; availableCount: number }`
    - `calculateCategoryShare(beratKg: number | null, totalBeratKg: number | null): number | null`
    - `clampPaginationPage(requestedPage: number, totalItems: number, pageSize: number): number`
    - `bankSampahMockDataset: BankSampahDataset`

- [ ] **Step 1: Write the failing test in `src/data/mock/bank-sampah-data.test.mjs`**

```js
import test from "node:test";
import assert from "node:assert/strict";
import {
  bankSampahMockDataset,
  calculateBankSampahCategoryTotal,
  calculateCategoryShare,
  clampPaginationPage,
  resolveBankSampahPeriod,
} from "./bank-sampah-data.ts";

test("bankSampahMockDataset menyediakan 6 periode bulanan dan 12 kategori konsisten", () => {
  assert.equal(bankSampahMockDataset.defaultPeriode, "2026-11");
  assert.equal(bankSampahMockDataset.daftarPeriode.length, 6);
  assert.equal(bankSampahMockDataset.trenBulanan.length, 6);

  for (const period of bankSampahMockDataset.daftarPeriode) {
    assert.equal(period.kategori.length, 12);
    const { totalBeratKg, totalSetoran } = calculateBankSampahCategoryTotal(
      period.kategori,
    );
    assert.equal(period.totalBeratKg, totalBeratKg);
    assert.equal(period.totalSetoran, totalSetoran);
  }
});

test("resolveBankSampahPeriod fallback ke defaultPeriode untuk parameter invalid atau kosong", () => {
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, "2026-09").periode,
    "2026-09",
  );
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, "2099-99").periode,
    "2026-11",
  );
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, "").periode,
    "2026-11",
  );
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, null).periode,
    "2026-11",
  );
});

test("BR-07: berat 0 kg nyata dibedakan dari null dan porsi tidak menghasilkan NaN/Infinity", () => {
  const sample = [
    {
      id: "a",
      kode: "BS-01",
      namaKategori: "Botol PET",
      kelompok: "plastik",
      beratKg: 100,
      beratBulanLaluKg: 80,
      jumlahSetoran: 10,
    },
    {
      id: "b",
      kode: "BS-02",
      namaKategori: "Elektronik Ringan",
      kelompok: "lainnya",
      beratKg: 0,
      beratBulanLaluKg: 5,
      jumlahSetoran: 0,
    },
    {
      id: "c",
      kode: "BS-03",
      namaKategori: "Minyak Jelantah",
      kelompok: "lainnya",
      beratKg: null,
      beratBulanLaluKg: 12,
      jumlahSetoran: null,
    },
  ];

  const totals = calculateBankSampahCategoryTotal(sample);
  assert.equal(totals.totalBeratKg, 100);
  assert.equal(totals.totalSetoran, 10);
  assert.equal(totals.availableCount, 2);

  assert.equal(calculateCategoryShare(25, 100), 25);
  assert.equal(calculateCategoryShare(0, 100), 0);
  assert.equal(calculateCategoryShare(null, 100), null);
  assert.equal(calculateCategoryShare(25, 0), null);
  assert.equal(calculateCategoryShare(25, null), null);

  const allNull = calculateBankSampahCategoryTotal([sample[2]]);
  assert.equal(allNull.totalBeratKg, null);
  assert.equal(allNull.totalSetoran, null);

  // Pastikan dataset mock memiliki contoh nyata 0 kg dan null untuk verifikasi UI BR-07
  const hasZeroKg = bankSampahMockDataset.daftarPeriode.some((p) =>
    p.kategori.some((k) => k.beratKg === 0),
  );
  const hasNullKg = bankSampahMockDataset.daftarPeriode.some((p) =>
    p.kategori.some((k) => k.beratKg === null),
  );
  assert.equal(hasZeroKg, true);
  assert.equal(hasNullKg, true);
});

test("clampPaginationPage menjepit halaman saat filter memperkecil jumlah baris", () => {
  assert.equal(clampPaginationPage(2, 12, 10), 2);
  assert.equal(clampPaginationPage(2, 3, 10), 1);
  assert.equal(clampPaginationPage(0, 12, 10), 1);
  assert.equal(clampPaginationPage(3, 0, 10), 1);
});

test("BR-01 & BR-09: dataset mock bebas field finansial dan identitas pribadi warga", () => {
  const serialized = JSON.stringify(bankSampahMockDataset).toLowerCase();
  const forbiddenKeys = [
    '"saldo"',
    '"harga"',
    '"rupiah"',
    '"nominal"',
    '"namawarga"',
    '"namanasabah"',
    '"alamat"',
    '"nik"',
    '"rekening"',
  ];
  for (const key of forbiddenKeys) {
    assert.equal(
      serialized.includes(key),
      false,
      `Dataset tidak boleh mengandung kunci terlarang ${key}`,
    );
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --loader ./tests/loader.mjs --test src/data/mock/bank-sampah-data.test.mjs`  
Expected: FAIL (`ERR_MODULE_NOT_FOUND` untuk `./bank-sampah-data.ts`).

- [ ] **Step 3: Create `src/types/bank-sampah.ts`**

Definisikan seluruh interface strict (Zero `any`) sesuai bagian **Kontrak Tipe Data** pada spec:
- `BankSampahCategoryGroup = "plastik" | "kertas" | "logam_kaca" | "lainnya"`
- `BankSampahCategoryItem`, `BankSampahMonthlyPoint`, `BankSampahSourceMeta`, `BankSampahPeriodData`, `BankSampahDataset`

- [ ] **Step 4: Implement `src/data/mock/bank-sampah-data.ts`**

Implementasikan:
- `BANK_SAMPAH_GROUP_LABELS` (Plastik, Kertas & Kardus, Logam & Kaca, Lainnya).
- `resolveBankSampahPeriod(dataset, periodeParam)`: mencari periode yang cocok di `dataset.daftarPeriode`, fallback ke `dataset.defaultPeriode` (atau elemen pertama).
- `calculateBankSampahCategoryTotal(items)`: menjumlahkan hanya nilai non-null (`typeof === "number"`), mengembalikan `null` jika tidak ada satu pun angka valid (`availableCount === 0`), tetap menghitung `0` sebagai valid (`BR-07`).
- `calculateCategoryShare(beratKg, totalBeratKg)`: mengembalikan `null` bila `beratKg === null || totalBeratKg === null || totalBeratKg <= 0`, selain itu `(beratKg / totalBeratKg) * 100`.
- `clampPaginationPage(requestedPage, totalItems, pageSize)`: menghitung `totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)))` dan mengembalikan `Math.min(Math.max(1, requestedPage), totalPages)`.
- `bankSampahMockDataset`: 6 periode (`2026-06` s.d. `2026-11`, default `2026-11`), masing-masing 12 kategori sampah anorganik (Botol PET, Plastik PP/HDPE, Plastik Kemasan, Kardus/Karton, Kertas HVS/Arsip, Koran/Majalah, Besi/Logam, Aluminium/Kaleng, Tembaga/Kuningan, Botol Kaca, Minyak Jelantah, Elektronik Ringan). Pastikan:
  - Total tiap periode diturunkan langsung dari `calculateBankSampahCategoryTotal` sehingga selalu sinkron 100% dengan tabel dan `trenBulanan`.
  - Periode `2026-11` memiliki minimal 1 kategori bernilai `0` kg nyata (mis. `Elektronik Ringan: 0 kg`).
  - Periode `2026-06` memiliki minimal 1 kategori `null` (belum terlapor) untuk menguji state `"Data tidak tersedia"` (`BR-07`).
  - Periode `2026-11` berstatus `"mutakhir"`, dan minimal 1 periode historis atau meta menunjukkan status `"perlu_pembaruan"` dengan 3 waktu `BR-11` terpisah (`periodeData`, `waktuSumberWib`, `waktuImporWib`).

- [ ] **Step 5: Run tests & typecheck to verify Task 1 passes**

Run:
```powershell
node --experimental-strip-types --loader ./tests/loader.mjs --test src/data/mock/bank-sampah-data.test.mjs
npx tsc --noEmit
```
Expected: Seluruh 5 test PASS, `tsc --noEmit` keluar dengan kode 0 tanpa error.

- [ ] **Step 6: Commit Task 1**

```powershell
git add src/types/bank-sampah.ts src/data/mock/bank-sampah-data.ts src/data/mock/bank-sampah-data.test.mjs
git commit -m "feat(bank-sampah): tambah tipe domain, helper kalkulasi, dan data mock"
```

---

### Task 2: Disclaimer Banner (`BR-09` & `FR-54`) & Source Status Card (`BR-11`)

**Files:**
- Create: `src/components/bank-sampah/disclaimer-banner.tsx`
- Create: `src/components/bank-sampah/source-status-card.tsx`

**Interfaces:**
- Consumes: `BankSampahSourceMeta` dari `@/types/bank-sampah`, `Alert`/`AlertTitle`/`AlertDescription` dari `@/components/ui/alert`, `Badge` dari `@/components/ui/badge`, ikon dari `@/icons` (`InfoCircleIcon`, `CheckCircleIcon`, `AlertIcon`, `ClockIcon`, `DatabaseIcon`).
- Produces:
  - `export default function DisclaimerBanner()` (tanpa props wajib; atau opsional `className?: string`)
  - `export interface SourceStatusCardProps { meta: BankSampahSourceMeta }`
  - `export default function SourceStatusCard({ meta }: SourceStatusCardProps)`

- [ ] **Step 1: Create `src/components/bank-sampah/disclaimer-banner.tsx`**

Buat komponen presentasional (tanpa `"use client"` karena statis murni) memakai `Alert` (`variant="info"`) dengan `InfoCircleIcon`:
- Judul: `"Informasi Agregat Baca-Saja (BR-09 & FR-54)"`
- Deskripsi eksplisit: menegaskan bahwa halaman ini hanya menyajikan rekap agregat berat sampah terpilah (`kg`) dari berkas Excel maupun API pasif timbangan Bank Sampah, **tidak** mengelola saldo nasabah/harga/transaksi keuangan, serta **tidak** mengendalikan perangkat keras atau sensor IoT.
- Gunakan padding/spacing 8pt grid (`p-4`), logical properties (`ps`/`pe`), dan dukungan dark mode bawaan `Alert`.

- [ ] **Step 2: Create `src/components/bank-sampah/source-status-card.tsx`**

Buat kartu ke-3 pada grid KPI yang seragam dengan visual `MetricCard` (`rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]`):
- Header: judul `"Status Sumber Data"` + badge `Badge` (`variant="light"`, `color="success"` `"Terkini"` dengan `CheckCircleIcon`, atau `color="warning"` `"Perlu Diperbarui"` dengan `AlertIcon`).
- Subheader saluran integrasi pasif (`meta.saluranIntegrasi`) dengan `DatabaseIcon`.
- Daftar `<dl>` memisahkan **3 waktu `BR-11`** secara eksplisit dengan `tabular-nums`:
  1. `Periode Data`: `meta.periodeData`
  2. `Waktu Sumber (WIB)`: `meta.waktuSumberWib`
  3. `Waktu Impor (WIB)`: `meta.waktuImporWib`

- [ ] **Step 3: Verify lint and types**

Run:
```powershell
npm run lint
npx tsc --noEmit
```
Expected: 0 error, 0 warning.

- [ ] **Step 4: Commit Task 2**

```powershell
git add src/components/bank-sampah/disclaimer-banner.tsx src/components/bank-sampah/source-status-card.tsx
git commit -m "feat(bank-sampah): tambah banner disclaimer BR-09 dan kartu status sumber BR-11"
```

---

### Task 3: Monthly Bar Chart & Paginated Category Table

**Files:**
- Create: `src/components/bank-sampah/monthly-bar-chart.tsx`
- Create: `src/components/bank-sampah/category-table.tsx`

**Interfaces:**
- Consumes:
  - `BankSampahMonthlyPoint`, `BankSampahCategoryItem`, `BankSampahCategoryGroup` dari `@/types/bank-sampah`
  - `BANK_SAMPAH_GROUP_LABELS`, `calculateBankSampahCategoryTotal`, `calculateCategoryShare`, `clampPaginationPage` dari `@/data/mock/bank-sampah-data`
  - `calculateDelta`, `cn`, `formatNumber`, `formatPercentage`, `formatPercentageDelta`, `formatWeightKg` dari `@/utils`
  - Primitif UI: `@/components/ui/badge`, `@/components/ui/table`, `@/components/ui/pagination`, `@/components/ui/button`
  - Ikon: `@/icons` (`ArrowUpIcon`, `ArrowDownIcon`, `MinusIcon`)
- Produces:
  - `export interface MonthlyBarChartProps { data: BankSampahMonthlyPoint[]; activePeriode: string }`
  - `export default function MonthlyBarChart({ data, activePeriode }: MonthlyBarChartProps)`
  - `export interface CategoryTableProps { items: BankSampahCategoryItem[]; periodeLabel: string }`
  - `export default function CategoryTable({ items, periodeLabel }: CategoryTableProps)`

- [ ] **Step 1: Create `src/components/bank-sampah/monthly-bar-chart.tsx`**

Komponen `"use client"` dengan aturan ketat:
- Dynamic import ApexCharts di level modul: `const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false, loading: () => <div className="h-72 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" /> });`
- Grafik batang (`type="bar"`, `height={300}`, `distributed: true`, `columnWidth: "46%"`, `borderRadius: 6`).
- Batang bulan yang cocok dengan `activePeriode` berwarna Pine Green (`#059669`), bulan lain berwarna netral/lembut (`#94A3B8` / `#CBD5E1`) agar periode aktif langsung menonjol.
- Nilai `null` dilewatkan sebagai `null` ke series ApexCharts (tidak diubah paksa jadi `0`) dan tooltip memformat angka dengan `formatWeightKg(val)`.
- Bila seluruh titik `totalBeratKg === null`, tampilkan empty state berbingkai dengan badge `"Data tidak tersedia"` (`BR-07`).

- [ ] **Step 2: Create `src/components/bank-sampah/category-table.tsx`**

Komponen `"use client"` (tanpa nested components — pisahkan helper murni seperti `getVisiblePageNumbers` di level modul):
- State lokal: `selectedGroup: "semua" | BankSampahCategoryGroup` (default `"semua"`) dan `requestedPage: number` (default `1`).
- **Derived state langsung saat render (tanpa `useEffect`):**
  - `filteredItems`: saring `items` berdasarkan `selectedGroup`.
  - `PAGE_SIZE = 10`.
  - `totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE))`.
  - `currentPage = clampPaginationPage(requestedPage, filteredItems.length, PAGE_SIZE)`.
  - `paginatedItems = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)`.
  - `groupTotals = calculateBankSampahCategoryTotal(filteredItems)` dan `overallTotals = calculateBankSampahCategoryTotal(items)` (untuk menghitung porsi % terhadap total periode).
- Kontrol atas: segmented filter tombol `Button` (`size="sm"`, `variant="default"` saat aktif / `"outline"` saat tidak aktif) untuk `"Semua"`, `"Plastik"`, `"Kertas & Kardus"`, `"Logam & Kaca"`, `"Lainnya"` (reset `requestedPage` ke `1` di handler klik).
- Tabel responsif dibungkus `<div className="overflow-x-auto">` memakai `@/components/ui/table`:
  - Kolom: `Kategori Sampah` (kode + nama), `Kelompok` (`Badge` light), `Total Berat (kg)` (`text-end tabular-nums` — `0 kg` tetap `"0 kg"`, `null` tampil `Badge` `"Data tidak tersedia"`), `Porsi (%)` (`text-end tabular-nums` via `calculateCategoryShare` + `formatPercentage`), `vs Bulan Lalu` (`text-end tabular-nums` via `calculateDelta` + `formatPercentageDelta`, atau `MinusIcon` / `"Data tidak tersedia"` bila null), `Frekuensi Setoran` (`text-end tabular-nums`, agregat count tanpa identitas warga).
  - Baris footer total tabel (`bg-gray-50/80 dark:bg-white/[0.04]`): menampilkan jumlah berat terpilah & total setoran dari `groupTotals`.
- **Footer Paginasi Terpadu (`AGENTS.md §4.F`):**
  - Sisi kiri: `"Menampilkan X–Y dari N kategori"` dengan `tabular-nums`.
  - Sisi kanan (disembunyikan jika `totalPages <= 1`):
    - Mobile (`< sm`): Compact Stepper (`"Hal. X dari Y"` `tabular-nums` + `PaginationPrevious` & `PaginationNext` `size="icon"`).
    - Desktop (`≥ sm`): `Pagination` lengkap dengan `PaginationPrevious`, tombol nomor halaman (`PaginationLink isActive={...}`), `PaginationEllipsis` bila perlu, dan `PaginationNext`.

- [ ] **Step 3: Verify lint and types**

Run:
```powershell
npm run lint
npx tsc --noEmit
```
Expected: 0 error, 0 warning.

- [ ] **Step 4: Commit Task 3**

```powershell
git add src/components/bank-sampah/monthly-bar-chart.tsx src/components/bank-sampah/category-table.tsx
git commit -m "feat(bank-sampah): tambah grafik batang bulanan dan tabel kategori berpaginasi"
```

---

### Task 4: Client Orchestrator, Server Page & Sidebar Navigation

**Files:**
- Create: `src/components/bank-sampah/index.tsx`
- Create: `src/app/admin/bank-sampah/page.tsx`
- Modify: `src/layout/app-layout/sidebar/data.tsx:1-32`

**Interfaces:**
- Consumes:
  - `BankSampahDataset` dari `@/types/bank-sampah`
  - `BANK_SAMPAH_GROUP_LABELS`, `bankSampahMockDataset`, `resolveBankSampahPeriod` dari `@/data/mock/bank-sampah-data`
  - `DisclaimerBanner` dari `./disclaimer-banner`
  - `SourceStatusCard` dari `./source-status-card`
  - `MonthlyBarChart` dari `./monthly-bar-chart`
  - `CategoryTable` dari `./category-table`
  - `ImportActionBar` dari `@/components/sinkronisasi/import-action-bar` & `ImportPreviewData` dari `@/components/sinkronisasi/import-dialog`
  - `MetricCard` dari `@/components/shared/metric-card`
  - `ComponentCard` dari `@/components/common/component-card`
  - `PageBreadcrumb` dari `@/components/common/page-breadcrumb`
  - `Select`, `SelectContent`, `SelectItem`, `SelectTrigger`, `SelectValue` dari `@/components/ui/select`
  - `Button` dari `@/components/ui/button`
  - `useDashboardFilters` dari `@/hooks/use-dashboard-filters`
  - `calculateDelta`, `formatWeightKg` dari `@/utils`
  - Ikon: `ArchiveIcon`, `BoxIcon`, `FilterIcon`, `TaskIcon` dari `@/icons`
- Produces:
  - `export interface BankSampahSectionProps { dataset: BankSampahDataset }`
  - `export default function BankSampahSection({ dataset }: BankSampahSectionProps)`
  - Route `/admin/bank-sampah` (`export default function BankSampahPage()`) + menu sidebar `bankSampah`

- [ ] **Step 1: Create `src/components/bank-sampah/index.tsx`**

Komponen `"use client"` yang mengorkestrasi seluruh halaman:
- Membaca `periodeParam = getFilter("periode", dataset.defaultPeriode)` via `useDashboardFilters()`.
- Menurunkan `activePeriod = resolveBankSampahPeriod(dataset, periodeParam)` langsung saat render.
- Membangun `sourceForImport: SourceStatusItem` dan `importPreview: ImportPreviewData` (6 baris pertama kategori agregat: Kode, Kategori, Kelompok, Berat (kg), Frekuensi Setoran — nol PII & nol rupiah) untuk `ImportActionBar`.
- Menghitung `weightTrend` dan `depositTrend` memakai `calculateDelta` hanya bila nilai kini & sebelumnya keduanya tidak `null` (`BR-07`).
- Merender berurutan dengan `space-y-6`:
  1. `ImportActionBar` (`title="Pembaruan Data Bank Sampah"`, `buttonLabel="Impor Data Bank Sampah"`, `successEntityLabel="Data Bank Sampah"`, `rowUnit="kategori sampah"`).
  2. `DisclaimerBanner`.
  3. Bar Filter Periode: label `"Periode Laporan"`, `Select` (`value={activePeriod.periode}`, `onValueChange={(val) => { if (val) setFilters({ periode: val }); }}`) dengan item dari `dataset.daftarPeriode` (urutan terbaru di atas), plus tombol `Button` (`variant="outline"`, `size="sm"`, ikon `FilterIcon`, label `"Atur Ulang"`) yang aktif saat `activePeriod.periode !== dataset.defaultPeriode` untuk memanggil `resetFilters()`.
  4. Grid 3 Kartu (`grid-cols-1 gap-4 lg:grid-cols-3 sm:gap-6`):
     - `MetricCard`: `"Total Sampah Terpilah"`, `value={activePeriod.totalBeratKg}`, `unit="kg"`, `icon={<ArchiveIcon className="size-5 text-brand-600 dark:text-brand-400" />}`, `trend={weightTrend}`.
     - `MetricCard`: `"Aktivitas Penyetoran Agregat"`, `value={activePeriod.totalSetoran}`, `unit="setoran"`, `sublabel` atau `trend={depositTrend}` beserta keterangan jumlah unit aktif agregat (mis. `"Dari 4 unit bank sampah aktif · Tanpa data pribadi"` saat tren tidak tersedia, atau tampilkan keterangan unit aktif di `comparisonLabel`).
     - `SourceStatusCard`: `meta={activePeriod.sumber}`.
  5. `ComponentCard` (`title="Tren Bulanan Tonase Bank Sampah"`, `desc="Akumulasi berat sampah terpilah (kg) dari file rekap dan API timbangan selama 6 bulan terakhir"`) → `<MonthlyBarChart data={dataset.trenBulanan} activePeriode={activePeriod.periode} />`.
  6. `ComponentCard` (`title="Rincian Kategori Sampah Terpilah"`, `desc="Distribusi berat (kg) dan frekuensi penyetoran agregat per kategori untuk periode terpilih"`) → `<CategoryTable items={activePeriod.kategori} periodeLabel={activePeriod.label} />`.

- [ ] **Step 2: Create `src/app/admin/bank-sampah/page.tsx`**

Server Component (DILARANG `"use client"`):
- Ekspor `metadata: Metadata` (`title: "Informasi Bank Sampah | Gempolin Kelurahan Gempolsari"`, `description: "Rekapitulasi agregat penimbangan sampah terpilah Bank Sampah Kelurahan Gempolsari"`).
- Render `<div className="space-y-6">` berisi `<PageBreadcrumb pageTitle="Informasi Bank Sampah" />` dan `<Suspense fallback={<BankSampahSkeleton />}>` (gunakan skeleton inline JSX sederhana atau komponen terpisah — ingat dilarang nested component `function` di dalam `BankSampahPage`!) membungkus `<BankSampahSection dataset={bankSampahMockDataset} />`.

- [ ] **Step 3: Restore sidebar link in `src/layout/app-layout/sidebar/data.tsx`**

Tambahkan `ArchiveIcon` pada import dari `@/icons` dan tambahkan item berikut ke array `navItems` di antara `demografi` dan `sinkronisasi`:
```tsx
  {
    icon: <ArchiveIcon className="size-6" />,
    key: "bankSampah",
    path: "/admin/bank-sampah",
  },
```
*(Key `"bankSampah"` sudah tersedia di `src/messages/id.json` dan `src/messages/en.json`.)*

- [ ] **Step 4: Run full verification suite (Tests + Lint + TypeScript)**

Run:
```powershell
node --experimental-strip-types --loader ./tests/loader.mjs --test src/data/mock/bank-sampah-data.test.mjs
npm run lint
npx tsc --noEmit
```
Expected:
- Semua unit test `bank-sampah-data.test.mjs` PASS (5/5).
- `npm run lint` lulus dengan 0 error dan 0 warning (termasuk custom rule Server Component pada `page.tsx`).
- `npx tsc --noEmit` lulus dengan 0 error.

- [ ] **Step 5: Commit Task 4**

```powershell
git add src/components/bank-sampah/index.tsx src/app/admin/bank-sampah/page.tsx src/layout/app-layout/sidebar/data.tsx
git commit -m "feat(bank-sampah): tambah halaman admin bank sampah dan aktifkan menu sidebar"
```
