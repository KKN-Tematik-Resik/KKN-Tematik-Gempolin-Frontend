# Dokumen Desain Fitur: Informasi Bank Sampah (A-05 / FS-06)

**Tanggal:** 2026-12-04  
**Branch:** `feat/admin-bank-sampah` (berbasis `dev`)  
**Referensi Spesifikasi:**
- SRS V3 — `FS-06: Informasi Bank Sampah` (1 UC, 6 FR, `BR-09`, `TBD-07`)
- [01-design-system-guideline.md](./01-design-system-guideline.md)
- [02-gempolsari-dashboard-spec.md](./02-gempolsari-dashboard-spec.md) (§A-05)
- [03-code-guideline-and-best-practices.md](./03-code-guideline-and-best-practices.md)
- [04-frontend-state-and-url-flow.md](./04-frontend-state-and-url-flow.md)
- [05-ui-component-inventory.md](./05-ui-component-inventory.md)

---

## 1. Tujuan & Latar Belakang (*Intent & Why*)

Pada pembaruan SRS V3 dari mitra, fitur **FS-06 Informasi Bank Sampah** tetap menjadi bagian resmi sistem. Sebelumnya, placeholder halaman `/admin/bank-sampah` dan item menunya di sidebar sempat dihapus (commit `0cdcba1`), sementara folder `src/components/bank-sampah/` masih kosong.

Halaman `/admin/bank-sampah` perlu dibangun kembali sebagai **tampilan agregat baca-saja (*read-only*)** bagi Admin Kelurahan untuk memantau hasil penimbangan sampah terpilah non-organik (satuan `kg`) yang bersumber dari berkas rekap Excel maupun API timbangan IoT, sekaligus menjaga keseragaman alur impor file (`.xlsx`) dengan modul admin lain (`gempolin` & `demografi`).

---

## 2. Tujuan, Bukan-Tujuan, dan Batasan Mutlak

### Tujuan (*Goals*)
- Menyajikan ringkasan agregat berat sampah terpilah (`kg`), aktivitas penyetoran/partisipan secara agregat, dan status kemutakhiran sumber Bank Sampah per periode (`?periode=YYYY-MM`).
- Menyajikan tren tonase bulanan (6 bulan terakhir) dalam grafik batang interaktif dan rincian per kategori sampah dalam tabel berpaginasi.
- Menyediakan akses pembaruan berkas Excel (`.xlsx`) melalui `ImportActionBar` terpadu dengan pratinjau data agregat.
- Mengembalikan navigasi **Bank Sampah** di sidebar Admin Kelurahan.

### Bukan-Tujuan (*Non-Goals*)
- Tidak mengubah halaman Status Sinkronisasi (`/admin/sinkronisasi`) atau Dashboard Internal (`/admin`) di branch ini — pembaruan sumber ke-3 di halaman sinkronisasi akan dikerjakan terpisah pada branch modul Sinkronisasi agar PR tetap terfokus.
- Tidak memecah data ke tingkat RT/RW/unit sebelum kontrak data `TBD-07` dari mitra final.

### Anti-Goals & Batasan Mutlak (*Constraints*)
- **`BR-09` & `FR-56` (Tanpa Transaksi Keuangan):** Dilarang menampilkan/mengelola harga beli, rupiah, setor/tarik tunai, atau saldo nasabah.
- **`FR-54` (Tanpa Kontrol Perangkat Keras IoT):** Dilarang menyertakan tombol perintah, kalibrasi, sinkronisasi langsung ke perangkat keras, atau kontrol sensor timbangan IoT. Data IoT bersifat pasif (hanya baca angka `kg` via file/API).
- **`BR-01` (Privasi Warga):** Dilarang menampilkan nama nasabah, NIK, nomor rekening, nomor rumah, atau alamat detail warga di kartu, tabel, maupun pratinjau impor.
- **`BR-07` (Nol Nyata vs Data Kosong):** Nilai `null` wajib menampilkan badge `"Data tidak tersedia"`, sedangkan berat `0` nyata tetap ditampilkan `"0 kg"`.
- **`BR-11` (Pemisahan 3 Waktu):** Status sumber wajib memisahkan **Periode Data**, **Waktu Sumber Lapangan / IoT (WIB)**, dan **Waktu Impor Sistem (WIB)**.
- **Standar Rekayasa `AGENTS.md`:** `page.tsx` wajib Server Component (tanpa `"use client"`), Zero `any`, dynamic import untuk ApexCharts (`ssr: false` + skeleton), tidak ada komponen bersarang, tidak ada `<svg>` inline (gunakan `@/icons`), gunakan `@/i18n/navigation`, logical properties (`ms/me/ps/pe/start/end`), kelas `tabular-nums` pada seluruh angka, dukungan Light & Dark Mode, dan paginasi tabel terpadu (`@/components/ui/pagination`, default 10 baris/halaman, dual-mode mobile/desktop).

---

## 3. Pendekatan yang Dipertimbangkan (*Approaches*)

1. **Opsi 1 — Sesuai Spec A-05 + Impor File *(Dipilih)***
   - Mencakup `ImportActionBar`, Banner Disclaimer `BR-09`/`FR-54`, filter periode URL (`?periode=YYYY-MM`), 3 kartu KPI, grafik batang bulanan, dan tabel rincian kategori sampah berpaginasi.
   - *Trade-off:* Selaras langsung dengan `02-gempolsari-dashboard-spec.md` §A-05 dan pola `gempolin`/`demografi`, mendukung jalur file maupun API (`FS-06`), serta aman terhadap `TBD-07` yang kontrak datanya belum final.
2. **Opsi 2 — Opsi 1 + Rekap per Wilayah RW / Unit Bank Sampah**
   - Menambahkan filter RW dan tabel kedua per unit/RW.
   - *Trade-off:* Lebih rinci secara spasial, namun berisiko rombak besar bila kontrak data `TBD-07` ternyata hanya menyediakan agregat kelurahan per kategori.
3. **Opsi 3 — Baca-Saja Murni Tanpa `ImportActionBar`**
   - Menghilangkan tombol impor file di halaman.
   - *Trade-off:* Lebih singkat, namun tidak memfasilitasi skenario impor file yang disebut di `FS-06` dan tidak konsisten dengan modul admin lain.

**Keputusan:** **Opsi 1** dipilih bersama pengguna.

---

## 4. Arsitektur & Rancangan Antarmuka

### Tata Letak Halaman (`/admin/bank-sampah`)

```text
PageBreadcrumb ("Informasi Bank Sampah")
├── ImportActionBar ("Pembaruan Data Bank Sampah" · tombol "Impor Data Bank Sampah" + pratinjau agregat kategori)
├── DisclaimerBanner (Alert info permanen: BR-09 tanpa transaksi keuangan/saldo & FR-54 tanpa kontrol perangkat IoT)
├── Filter Periode Bar (Select periode YYYY-MM terhubung ?periode=... + tombol Reset bila bukan periode terbaru)
├── Grid 3 Kartu Ringkasan (1 kolom mobile, 3 kolom lg):
│   ├── MetricCard 1: Total Sampah Terpilah (kg + delta % vs bulan sebelumnya, BR-07 null-safe)
│   ├── MetricCard 2: Aktivitas Penyetoran Agregat (jumlah transaksi/setoran agregat & jumlah unit aktif, tanpa nama/saldo)
│   └── SourceStatusCard: Status Sumber Data (Badge Terkini / Perlu Diperbarui, metode terima File/API pasif, 3 waktu BR-11)
├── ComponentCard: Tren Bulanan Sampah Terpilah Bank Sampah
│   └── MonthlyBarChart (ApexCharts bar chart 6 bulan, dynamic ssr:false + skeleton, Pine Green #059669, highlight periode aktif)
└── ComponentCard: Rincian Kategori Sampah Terpilah
    ├── Kontrol ringan: Filter kelompok kategori (Semua / Plastik / Kertas & Kardus / Logam & Kaca / Lainnya)
    ├── Tabel responsif (overflow-x-auto):
    │   Kolom: Kategori Sampah | Kelompok | Total Berat (kg) | Porsi (%) | Perubahan vs Bulan Lalu | Frekuensi Setoran (Agregat)
    │   + Baris ringkasan total periode aktif
    └── Footer Paginasi Terpadu (@/components/ui/pagination, 10 baris/halaman, dual-mode mobile compact stepper & desktop lengkap)
```

### Kontrak Tipe Data (`src/types/bank-sampah.ts`)
- `BankSampahCategoryGroup = "plastik" | "kertas" | "logam_kaca" | "lainnya"`
- `BankSampahCategoryItem`: `{ id, kode, namaKategori, kelompok, beratKg: number | null, beratBulanLaluKg: number | null, jumlahSetoran: number | null }`
- `BankSampahMonthlyPoint`: `{ periode: string; labelSingkat: string; totalBeratKg: number | null; totalSetoran: number | null }`
- `BankSampahSourceMeta`: `{ namaSumber, saluranIntegrasi: "File Excel (.xlsx) / API Timbangan Pasif", periodeData, waktuSumberWib, waktuImporWib, status: "mutakhir" | "perlu_pembaruan", catatanStatus }`
- `BankSampahPeriodData`: `{ periode: string; label: string; totalBeratKg: number | null; previousTotalBeratKg: number | null; totalSetoran: number | null; previousTotalSetoran: number | null; jumlahUnitAktif: number | null; sumber: BankSampahSourceMeta; kategori: BankSampahCategoryItem[] }`
- `BankSampahDataset`: `{ defaultPeriode: string; daftarPeriode: BankSampahPeriodData[]; trenBulanan: BankSampahMonthlyPoint[] }`

### Data Mock & Skenario Edge-Case (`src/data/mock/bank-sampah-data.ts`)
- Menyediakan 6 periode bulanan (`2026-06` s.d. `2026-11`, default `2026-11`).
- Setiap periode memiliki **12 kategori sampah terpilah** (mis. Botol PET, Plastik PP/HDPE, Plastik Kemasan, Kardus/Karton, Kertas HVS/Arsip, Koran/Majalah, Besi/Logam, Aluminium/Kaleng, Tembaga/Kuningan, Botol Kaca, Minyak Jelantah, Elektronik Ringan) agar paginasi 10 baris/halaman langsung teruji di 2 halaman.
- Menyertakan minimal 1 kategori bernilai `0` kg nyata (tampil `"0 kg"`) dan 1 periode opsional/skenario `null` (mis. `2026-06` memiliki 1 kategori belum terlapor `null`) untuk membuktikan kepatuhan `BR-07` (`"Data tidak tersedia"`).
- Menambahkan helper murni (`calculateBankSampahTotals`, `calculateCategoryShare`) agar kalkulasi teruji oleh unit test (`bank-sampah-data.test.mjs`) tanpa bergantung DOM.

### Pemetaan Berkas
- `src/types/bank-sampah.ts` *(baru)*
- `src/data/mock/bank-sampah-data.ts` *(baru)*
- `src/data/mock/bank-sampah-data.test.mjs` *(baru)*
- `src/app/admin/bank-sampah/page.tsx` *(baru — Server Component)*
- `src/components/bank-sampah/index.tsx` *(baru — Client orchestrator)*
- `src/components/bank-sampah/disclaimer-banner.tsx` *(baru)*
- `src/components/bank-sampah/source-status-card.tsx` *(baru)*
- `src/components/bank-sampah/monthly-bar-chart.tsx` *(baru)*
- `src/components/bank-sampah/category-table.tsx` *(baru)*
- `src/layout/app-layout/sidebar/data.tsx` *(ubah — kembalikan item `bankSampah` ke `/admin/bank-sampah` dengan `ArchiveIcon`)*

---

## 5. Catatan Terbuka (`TBD-07`) untuk Integrasi Backend Nanti
- Kontrak tipe data dan layer mock sengaja dipisahkan di `src/types/bank-sampah.ts` dan `src/data/mock/bank-sampah-data.ts` sehingga ketika skema final API/file timbangan IoT (`TBD-07`) disepakati dengan divisi backend/mitra, hanya adapter pengambilan data di `page.tsx` yang perlu diganti tanpa merombak komponen UI.
- Label KPI ke-2 dipilih menggunakan **"Aktivitas Penyetoran Agregat"** (total setoran & jumlah unit aktif agregat) — bukan daftar nasabah — agar 100% aman dari risiko privasi (`BR-01`) dan larangan keuangan (`BR-09`).
