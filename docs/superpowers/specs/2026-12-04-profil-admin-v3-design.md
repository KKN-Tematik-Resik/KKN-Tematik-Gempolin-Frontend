# Dokumen Desain Fitur: Profil & Keamanan Akun V3 (A-08 / FS-02 & FS-09)

**Tanggal:** 2026-12-04  
**Branch:** `feat/admin-profile` (sejajar dengan `dev`)  
**Referensi Spesifikasi:**
- SRS V3 — `FS-02: Dashboard Internal` (`BR-02` 2 peran, timeout sesi 30 menit [Draf])
- SRS V3 — `FS-09: Pengolahan Data Admin` (`BR-12` username unik tidak dapat diubah, +2 UC: ganti kata sandi sendiri & login multi-perangkat, +5 FR: validasi ganti sandi, perlakuan sesi perangkat lain saat ganti sandi, sesi bersamaan, akhiri sesi per perangkat, pengecualian Superadmin ganti sandi sendiri, `TBD-13`)
- [01-design-system-guideline.md](./01-design-system-guideline.md)
- [02-gempolsari-dashboard-spec.md](./02-gempolsari-dashboard-spec.md) (§A-08)
- [03-code-guideline-and-best-practices.md](./03-code-guideline-and-best-practices.md)

---

## 1. Tujuan & Latar Belakang (*Intent & Why*)

Implementasi Profil Admin sebelumnya (`src/components/profil/`) dibuat mengacu pada SRS V1 yang mengasumsikan peran internal tunggal (Admin Kelurahan) dan hanya menyediakan satu tombol "Keluar dari semua perangkat" serta tombol "Hapus Akun" yang selalu ditolak.

Pada SRS V3, kebutuhan akun & keamanan diperluas signifikan pada `FS-02` dan `FS-09`:
- Sistem kini memiliki **2 peran internal (`BR-02`)**: **Admin Kelurahan** dan **Superadmin**.
- **Superadmin** mendapat pengecualian eksplisit untuk **mengganti kata sandi dan mengelola sesinya sendiri**.
- Pengguna dapat **login bersamaan di beberapa perangkat**, melihat daftar sesi aktif, dan **mengakhiri sesi per perangkat**.
- Perubahan kata sandi harus mengatur **perlakuan sesi pada perangkat lain** (`TBD-13`).
- Kebijakan timeout ketidakaktifan sesi ditetapkan **30 menit** (`FS-02`, status Draf).
- Nama pengguna (`username`) bersifat unik dan **tidak dapat diubah (`BR-12`)**.

Selain itu, struktur folder perlu diselaraskan dengan konvensi tim (`src/app/admin/profil/components/` + `src/data/mock/profil-data.ts`) dan header `UserDropdown` perlu dibersihkan dari sisa data bawaan template (`Musharof Chowdhury`, tautan `/profile` 404).

---

## 2. Tujuan, Bukan-Tujuan, dan Batasan Mutlak

### Tujuan (*Goals*)
- Memperbarui `/admin/profil` agar mematuhi seluruh aturan SRS V3 (`BR-02`, `BR-12`, `FS-02`, `FS-09`).
- Menyediakan rute `/super-admin/profil` yang memakai komponen `ProfilClient` yang sama agar Superadmin dapat mengganti kata sandi dan mengelola sesinya sendiri tanpa keluar dari shell `/super-admin`.
- Menghubungkan interaksi antara **Ganti Kata Sandi** dan **Daftar Sesi Aktif Multi-Perangkat** secara nyata pada state klien (ketika opsi cabut sesi perangkat lain aktif, sesi perangkat lain langsung berakhir).
- Menyelaraskan struktur folder ke `src/app/admin/profil/components/` dan membersihkan `src/components/profil/`.
- Merapikan `UserDropdown` di header agar menampilkan identitas sesuai zona aktif (`/admin` vs `/super-admin`) dan menautkan ke rute profil yang benar tanpa link 404.

### Bukan-Tujuan (*Non-Goals*)
- Tidak membangun backend otentikasi/token JWT nyata (`TBD-01`); seluruh aksi sesi dan ganti kata sandi berjalan di lapisan mock modular yang siap disambungkan ke API.
- Tidak mengubah fitur CRUD akun admin di `/super-admin` (tetap fokus pada profil & sesi milik sendiri).
- Tidak menyentuh modul Bank Sampah maupun Status Sinkronisasi di branch ini.

### Batasan Mutlak (*Constraints*)
- **`BR-02` (2 Peran Internal):** Tidak ada pendaftaran (*sign-up*) mandiri publik; penghapusan akun admin bukan di halaman profil (dikelola Superadmin di `/super-admin`), sehingga tombol palsu "Hapus Akun" dari V1 wajib dihapus.
- **`BR-12` (Username Tidak Dapat Diubah):** Field `username` wajib tampil dan dikunci (*read-only / disabled*) saat pengguna mengubah informasi profil.
- **`FS-02` & `FS-09` / `TBD-13`:** Timeout sesi **30 menit** (status Draf) ditampilkan secara eksplisit; sesi dapat diakhiri per perangkat maupun seluruh perangkat lain; perlakuan sesi lain saat ganti kata sandi tersedia sebagai opsi yang secara default aktif (siap disesuaikan begitu `TBD-13` final).
- **Standar Rekayasa `AGENTS.md`:** `page.tsx` wajib Server Component (tanpa `"use client"`), Zero `any`, validasi form pakai `react-hook-form` + `zod`, tanpa komponen bersarang, tanpa `<svg>` inline (gunakan `@/icons`), navigasi wajib dari `@/i18n/navigation`, logical properties (`ms/me/ps/pe/start/end`), `tabular-nums`, dan dukungan Light/Dark Mode.

---

## 3. Pendekatan yang Dipertimbangkan (*Approaches*)

1. **Opsi 1 — Lengkap Sesuai V3 + Struktur Tim + Akses Superadmin *(Dipilih)***
   - Memindahkan komponen ke `src/app/admin/profil/components/` + `src/data/mock/profil-data.ts` + unit test, mengganti `DangerZoneCard` dengan `ActiveSessionsCard` (multi-perangkat & timeout 30 menit), menghubungkan opsi cabut sesi lain pada `ChangePasswordCard`, menambahkan `username` read-only (`BR-12`), menambahkan `/super-admin/profil`, dan merapikan `UserDropdown`.
   - *Trade-off:* Menyentuh 1 file bersama di header (`UserDropdown`) dan menambah rute `/super-admin/profil`, tetapi memenuhi 100% syarat V3 (`FS-02` & `FS-09`) secara bersih dan seragam dengan pola tim.
2. **Opsi 2 — Revisi Ringkas di Tempat Lama (`src/components/profil/`)**
   - Hanya memperbarui kartu di `src/components/profil/` tanpa menyentuh struktur folder, `UserDropdown`, atau `/super-admin/profil`.
   - *Trade-off:* Diff lebih kecil, namun menyisakan data template `Musharof Chowdhury` + link 404 di header, dan Superadmin tidak punya rute profil di bawah `/super-admin`.

**Keputusan:** **Opsi 1** dipilih bersama pengguna.

---

## 4. Arsitektur & Rancangan Antarmuka

### Tata Letak Halaman (`/admin/profil` & `/super-admin/profil`)

```text
PageBreadcrumb ("Profil & Keamanan Admin" / "Profil & Keamanan Superadmin")
└── ProfilClient (mengelola state bersama: sessions + banner notifikasi)
    ├── AdminInfoCard
    │   ├── Avatar inisial + Nama Lengkap + Badge Peran ("Admin Kelurahan" / "Superadmin")
    │   ├── Detail Grid: Username (@admin.gempolsari · Terkunci BR-12), Email Dinas, Telepon, Deskripsi Tugas
    │   └── Dialog Ubah Profil (field username disabled + keterangan BR-12)
    ├── AdminAddressCard (tampil pada Admin Kelurahan bila data alamat tersedia; tidak tampil di Superadmin sesuai BR-02)
    ├── ChangePasswordCard (react-hook-form + zod)
    │   ├── Input: Kata Sandi Saat Ini, Kata Sandi Baru, Konfirmasi Kata Sandi Baru (toggle intip sandi)
    │   ├── Checkbox (default aktif): "Akhiri seluruh sesi di perangkat lain setelah kata sandi diganti" (FS-09 / TBD-13)
    │   └── Saat submit sukses -> memanggil onRevokeOtherSessions jika dicentang & menampilkan ringkasan sesi yang diakhiri
    └── ActiveSessionsCard (menggantikan DangerZoneCard V1)
        ├── Header + Badge kebijakan "Timeout Sesi: 30 Menit (Draf · FS-02)" + ringkasan jumlah perangkat aktif
        ├── Daftar Perangkat Aktif (perangkat saat ini + perangkat lain):
        │   - Ikon perangkat, Nama perangkat & browser, Lokasi/jaringan, Waktu login & aktivitas terakhir (WIB, tabular-nums)
        │   - Badge "Perangkat Ini" pada sesi aktif saat ini
        │   - Tombol "Akhiri Sesi" pada tiap perangkat lain (FS-09: akhiri per perangkat)
        └── Footer Aksi Sesi:
            - Tombol "Keluar dari Semua Perangkat Lain" (nonaktif jika tidak ada perangkat lain)
            - Tombol "Keluar dari Perangkat Ini" (destructive/outline, mengarahkan ke /login)
```

### Kontrak Tipe Data (`src/types/profil.ts`)
- `AccountRole = "admin" | "superadmin"`
- `SessionDeviceType = "desktop" | "mobile" | "tablet"`
- `PersonalInfo`: `{ fullName, username, role: AccountRole, roleLabel, location, bio, email, phone }`
- `AddressInfo`: `{ country, cityState, postalCode, streetAddress }`
- `DeviceSession`: `{ id, deviceName, deviceType: SessionDeviceType, browser, location, loginAtWib, lastActiveWib, isCurrent: boolean }`
- `ProfilDataset`: `{ account: PersonalInfo; address?: AddressInfo; sessions: DeviceSession[]; sessionTimeoutMinutes: number }`

### Helper Murni & Unit Test (`src/data/mock/profil-data.ts` + `profil-data.test.mjs`)
- `revokeSessionById(sessions, sessionId)`: mencabut sesi target **hanya jika `isCurrent === false`** (mencegah penghapusan sesi perangkat saat ini secara tidak sengaja).
- `revokeOtherSessions(sessions)`: mempertahankan hanya sesi dengan `isCurrent === true` dan mengembalikan `{ remaining, revokedCount }`.
- `countOtherSessions(sessions)`: menghitung jumlah sesi perangkat lain.
- `adminProfilMockData` (`username: "admin.gempolsari"`, 3 perangkat aktif, `address` kantor Kelurahan Gempolsari, `sessionTimeoutMinutes: 30`).
- `superAdminProfilMockData` (`username: "superadmin.gempolsari"`, 2 perangkat aktif, tanpa `address`, `sessionTimeoutMinutes: 30`).

### Pemetaan Berkas
- `src/types/profil.ts` *(ubah — tambah `username`, `AccountRole`, `DeviceSession`, `ProfilDataset`)*
- `src/data/mock/profil-data.ts` *(baru — mock data Admin & Superadmin + pure session helpers)*
- `src/data/mock/profil-data.test.mjs` *(baru — unit test helper sesi & validasi skema sandi)*
- `src/app/admin/profil/components/schema.ts` *(pindah & perbarui — tambah `revokeOtherSessions`)*
- `src/app/admin/profil/components/admin-info-card.tsx` *(pindah & perbarui — tampilkan `username` read-only `BR-12` & badge peran)*
- `src/app/admin/profil/components/admin-address-card.tsx` *(pindah — dipertahankan untuk Admin Kelurahan)*
- `src/app/admin/profil/components/change-password-card.tsx` *(pindah & perbarui — opsi cabut sesi perangkat lain `FS-09`/`TBD-13`)*
- `src/app/admin/profil/components/active-sessions-card.tsx` *(baru — menggantikan `danger-zone-card.tsx` V1)*
- `src/app/admin/profil/components/profil-client.tsx` *(baru — orchestrator state sesi bersama)*
- `src/app/admin/profil/page.tsx` *(ubah — teruskan `adminProfilMockData` ke `ProfilClient`)*
- `src/app/super-admin/profil/page.tsx` *(baru — rute profil Superadmin memakai `ProfilClient` + `superAdminProfilMockData`)*
- `src/layout/header/user-dropdown/index.tsx` *(ubah — ganti data template `Musharof Chowdhury`, hapus link `/profile` 404, arahkan tautan profil sesuai zona `/admin` vs `/super-admin`)*
- `src/components/profil/*` *(hapus — seluruhnya dipindahkan/digantikan di `src/app/admin/profil/components/`)*

---

## 5. Catatan Terbuka (`TBD-13`) & Keputusan yang Diambil
- **Keputusan `AdminAddressCard`:** Tetap dipertahankan pada halaman `/admin/profil` (Admin Kelurahan) dan otomatis disembunyikan pada `/super-admin/profil` karena sesuai `BR-02` V3 Superadmin hanya mengelola akun admin, kata sandi, dan sesinya sendiri.
- **Keputusan `TBD-13` (batas sesi & perlakuan sesi lain saat ganti sandi):** Opsi *"Akhiri seluruh sesi di perangkat lain"* dibuat sebagai checkbox aktif secara default di form ganti kata sandi, sehingga jika mitra menetapkan kebijakan wajib cabut otomatis atau opsional saat `TBD-13` final, penyesuaiannya minimal.
