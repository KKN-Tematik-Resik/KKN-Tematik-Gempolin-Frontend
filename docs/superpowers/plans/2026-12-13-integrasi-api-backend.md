# Integrasi API Backend Gempolin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti seluruh data mock dengan 35 endpoint API backend Gempolin (publik, admin, impor, auth, superadmin) lewat satu pola penarikan data yang cepat, dan memvalidasi setiap form input dengan zod.

**Architecture:** Semua panggilan API terjadi di server (Server Component dan Server Action) lewat satu `apiFetch` yang memvalidasi respons dengan zod. Browser tidak pernah memanggil backend langsung, jadi tidak ada CORS dan token tidak bocor. Token Sanctum disimpan di cookie `HttpOnly`. Filter disimpan di URL, page membaca `searchParams`, lalu mengambil semua data paralel dengan `Promise.all`. Data publik di-cache 300 detik dengan tag `report`, data ber-token `no-store`. Peta memakai geojson dari backend (`participation/map`). Skema zod memangkas tiap fitur geojson menjadi geometri + kode RW/RT saja, karena statistiknya sudah ada di `data.regions`. Peta hanya di-fetch sekali per halaman, lalu semua filter peta dihitung di klien. Teks yang dilihat pengguna selalu berasal dari katalog pesan frontend dan tidak pernah dari `message` backend.

**Tech Stack:** Next.js 16 App Router (Server Components, Server Actions, `proxy.ts`), React 19, TypeScript strict, zod v4, react-hook-form + `@hookform/resolvers`, `node --test` (type stripping Node 26).

**Spec:**
- Dokumentasi API (OpenAPI 3.1.2, Scalar): `{API_BASE_URL}/../docs/api`. Spesifikasi tertanam di HTML halaman itu.
- `docs/superpowers/specs/03-code-guideline-and-best-practices.md` §3 (API client, Promise.all, tiga state UI)
- `docs/superpowers/specs/04-frontend-state-and-url-flow.md` (URL-first, Server State, larangan `useEffect` fetch, token di cookie HttpOnly)
- `AGENTS.md` (aturan mutlak, struktur folder, gerbang verifikasi)

## Global Constraints

- Zero `any`. Data eksternal masuk sebagai `unknown` lalu divalidasi zod (AGENTS §4A).
- `page.tsx` dan `layout.tsx` DILARANG memakai `"use client"`. `error.tsx` boleh (memang wajib client).
- Navigasi klien: `Link`, `useRouter`, dan `usePathname` diimpor dari `@/i18n/navigation`. `redirect()` di server boleh dari `next/navigation` (`localePrefix: "never"`).
- Tidak ada `<svg>` inline, ikon dari `@/icons`. Semua angka memakai `tabular-nums`. Setiap warna punya pasangan `dark:`.
- BR-01: tidak ada nama warga, nomor rumah, atau alamat di UI publik. Skema zod hanya mendeklarasikan field agregat, jadi field lain otomatis dibuang (`z.object` strip).
- BR-05/06/07: persentase = Σpembilang / Σpenyebut × 100. Penyebut ≤ 0 → `null` → badge "Data tidak tersedia". 0 kg yang nyata tetap `0 kg`.
- BR-04: rekap Gempolin per tanggal diolah, zona waktu WIB.
- NFR-22, pesan ke pengguna: `message` dan `errors` dari backend, `error.message`, kode status, nama field teknis, stack trace, dan log TIDAK PERNAH dirender ke UI. Semua teks galat dan sukses berasal dari frontend: `getApiErrorMessage` (Task 1), `fieldMessages` per form (Task 4/12/13), atau teks tetap di komponen. `console.error` hanya boleh di server (log terminal), tidak pernah ditampilkan.
- Login: kredensial salah dalam bentuk apa pun (401, 403, 422) hanya menampilkan `"Username atau kata sandi salah."`. Tidak boleh ada petunjuk field mana yang salah, apakah username terdaftar, atau apakah akun nonaktif.
- DILARANG membuat fitur transaksi operasional, keuangan bank sampah, perintah IoT, atau penugasan armada. Impor Excel (A-07) dan CRUD akun admin (superadmin) boleh karena endpoint-nya resmi.
- Modul yang diuji `node --test` (`*-schemas.ts`, `*-service.ts`, `client.ts`, `public-filter.ts`) DILARANG mengimpor `next/*` dan DILARANG memakai `enum` atau parameter properties TS (type stripping Node).
- Nama field form = nama field API (snake_case), supaya galat 422 Laravel `errors.{field}` langsung masuk ke `setError(field)` tanpa lapisan pemetaan.
- Verifikasi tiap task: `npm run lint` dan `npx tsc --noEmit` nol error. DILARANG `npm run build` (AGENTS §6.4).
- Pola header file test: salin baris 1–18 `src/lib/public-dashboard-service.test.mjs` (registerHooks alias `@/`), lalu `await import("./<modul>.ts")`. Jalankan dengan `node --test <file>`.

## Asumsi yang Wajib Dikonfirmasi ke Tim Backend

Plan ini berjalan dengan asumsi di bawah. Kalau backend menjawab lain, ubah titik yang disebut lalu jalankan ulang test-nya.

| # | Asumsi | Titik ubah |
|---|---|---|
| A1 | `user.role` bernilai `"superadmin"` untuk Superadmin dan `"admin"` untuk Admin Kelurahan | `homePathForRole` (Task 4) |
| A2 | Respons `POST /v1/admin/imports` sama dengan `GET /v1/admin/imports/{batch}` (`{success,message,data:batch}`). Di dokumentasi tertulis `string`. | `importBatchResponseSchema` (Task 11) |
| A3 | Status batch impor bernilai `staged`, `published`, `rejected`, `failed` | `IMPORT_STATUS_LABEL` (Task 11) |
| A4 | `GET /v1/superadmin/admins` tanpa `page` mengembalikan semua admin (jumlahnya kecil) | Task 12 |
| A5 | Admin Kelurahan tidak punya endpoint ganti sandi atau sesi, jadi kartunya disembunyikan untuk role admin | Task 13 |
| A6 | Backend bisa memberi daftar `issue_code` impor beserta artinya, supaya frontend menulis keterangan ramah per kode. Sebelum daftar itu ada, semua isu memakai keterangan umum. | `ISSUE_MESSAGES` (Task 11) |

Celah API yang memang belum ada (bukan bug frontend):
- **Bank Sampah:** `data: null` (TBD-05), tampil badge "Data tidak tersedia".
- **Riwayat audit impor:** tidak ada endpoint daftar batch, jadi tabel audit hanya berisi `latest_attempt` per sumber.
- **Artikel aktivitas:** tidak ada endpoint, tetap mock. Hanya form-nya yang dipindah ke zod (Task 14).
- **Metode pengolahan:** `processing_by_method: null`, grafik metode menampilkan state "tidak tersedia".
- **Komposisi per RT:** `by-region` tidak punya komposisi, jadi kolom organik/anorganik/residu per RT dihapus.
- **Timeout ketidakaktifan 30 menit (FR-20):** di luar cakupan plan ini.

## Cakupan Endpoint (35/35)

| Endpoint | Task | Catatan |
|---|---|---|
| `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | 4 | |
| `GET /public/regions` | 6 | Opsi filter RW/RT |
| `GET /public/summary` | 6 | Juga sumber kemutakhiran dan status Bank Sampah (`meta.sources`) |
| `GET /public/gempolin/trend`, `/public/gempolin/by-region` | 6 | |
| `GET /public/participation/map` | 7 | Statistik dan geometri peta P-02 |
| `GET /admin/summary`, `/admin/sources/status` | 8 | |
| `GET /admin/demography/participation` | 8 | Baris pemantauan RT |
| `GET /admin/participation/map` | 9 | Tabel hierarki + statistik + geometri peta A-04 dalam satu fetch |
| `GET /admin/gempolin/summary`, `/trend`, `/by-region`, `/compare` | 10 | |
| `POST /admin/imports`, `GET /admin/imports/{batch}`, `POST /admin/imports/{batch}/confirm` | 11 | |
| `GET/POST /superadmin/admins`, `PATCH/DELETE /superadmin/admins/{admin}`, `GET /superadmin/dashboard` | 12 | |
| `PUT /superadmin/password`, `GET /superadmin/sessions`, `DELETE /sessions/others`, `DELETE /sessions/{tokenId}` | 13 | |
| `GET /public/demography/participation`, `/public/gempolin/summary`, `/public/data-freshness`, `/public/bank-sampah/summary`, `/admin/data-freshness`, `/admin/bank-sampah/summary`, `GET /superadmin/admins/{admin}` | 3 (fetcher siap) | Sengaja tidak dipanggil halaman: isinya subset dari respons yang sudah diambil (`summary` memuat demografi, gempolin, `meta.sources`, dan bank sampah; daftar admin memuat detail). Memanggilnya hanya menambah request. Fetcher dan skemanya tetap dibuat dan diuji kalau nanti dibutuhkan. Untuk `GET /superadmin/admins/{admin}`, cukup `adminResponseSchema` (Task 12), tanpa fetcher. |

## Review Focus

1. **Backend mati, lambat, URL tunnel berganti, atau backend mengirim pesan teknis** (misalnya `"SQLSTATE[23000]…"` atau pesan validasi Laravel berbahasa Inggris). Halaman tidak boleh menggantung lebih dari 10 detik. Pengguna hanya melihat pesan ramah dari katalog frontend dan tombol "Coba Lagi", tidak pernah teks backend atau stack trace. Ditest di Task 1 (`getApiErrorMessage never leaks backend text`) dan Task 4 (`toActionError` dengan `fieldMessages`).
2. **Login salah dan sesi kedaluwarsa.** Username salah, kata sandi salah, akun nonaktif, atau galat validasi 422 semuanya menampilkan satu pesan `"Username atau kata sandi salah."` tanpa menyorot field tertentu. Token kedaluwarsa di tengah sesi → redirect ke `/login?expired=1` dengan banner, tanpa loop antara proxy dan login. Ditest di Task 4 (`loginErrorMessage`) dan dicek manual di Task 4 Step 9.
3. **URL filter berisi nilai ngawur** (`rw=abc`, `dari > sampai`, `indikator=xyz`, `rw=99` yang formatnya valid tapi tidak dikenal). Field rusak jatuh ke default. 422 dari backend menghasilkan state kosong "Data tidak tersedia untuk filter yang dipilih", bukan halaman error. Ditest di Task 5 dan Task 6.
4. **Berat berupa string dan penyebut nol.** `"23357.935"` harus terbaca 23357.935. Indikator dengan penyebut 0 harus jadi `null`, bukan `NaN` atau `0%`. Ditest di Task 2 dan Task 6.
5. **Upload impor di batas ukuran.** 10 MB tepat diterima, 10 MB + 1 byte ditolak dengan pesan yang sudah ada. `.xls` atau berkas kosong ditolak sebelum dikirim. 409 (perubahan cakupan) memunculkan checkbox `accept_coverage_change`, bukan galat generik. Tombol submit di semua form dinonaktifkan saat pending untuk mencegah submit ganda. Ditest di Task 11.

---

## Peta File

| File | Tanggung jawab |
|---|---|
| `src/lib/api/client.ts` | `apiFetch`, `ApiError`, `getApiErrorMessage`, `REPORT_TAG` |
| `src/lib/api/action-result.ts` | Tipe `ActionResult` dan `toActionError` untuk semua Server Action |
| `src/lib/api/report-schemas.ts` | Skema zod seluruh respons laporan (publik dan admin) |
| `src/lib/api/report.ts` | Fetcher laporan; `token` ada berarti `/v1/admin/*` |
| `src/lib/auth/schemas.ts` | `loginSchema`, skema user, `homePathForRole` |
| `src/lib/auth/session.ts` | Cookie token (`next/headers`) |
| `src/lib/auth/dal.ts` | `getCurrentUser`, `requireUser`, `requireToken`, `withAuthRedirect` |
| `src/lib/auth/actions.ts` | Server Action `logout` |
| `src/app/login/actions.ts` | Server Action `login` |
| `src/proxy.ts` | Cek optimistik cookie untuk `/admin` dan `/super-admin` |
| `src/lib/filters/public-filter.ts` | Parse URL ke `PublicFilterState` (zod `.catch`), `toApiPeriod`, `trendWindow`, `publicDateRangeSchema` |
| `src/lib/public-dashboard-service.ts` | (ganti isi) API ke `PublicDashboardViewModel` dan options |
| `src/lib/spatial-service.ts` | Region API ke `RtParticipationRecord`, list/filter/laporan RT (dipindah dari mock) |
| `src/lib/admin-dashboard-service.ts` | API ke metrik, status sumber, dan baris RT (A-02) |
| `src/lib/demografi-service.ts` | Region RT ke `DemografiDataset` (A-04) |
| `src/lib/gempolin-service.ts` | API ke `GempolinDataset` (A-03) |
| `src/lib/sinkronisasi-service.ts` | `sources/status` ke `SinkronisasiDataset` (A-07) |
| `src/lib/import/schemas.ts`, `src/lib/import/actions.ts` | Validasi dan Server Action impor |
| `src/lib/superadmin/schemas.ts`, `api.ts`, `actions.ts` | CRUD admin, dashboard, sesi, ganti sandi |
| `src/components/common/data-error-state.tsx` | UI galat ramah + tombol "Coba Lagi" (dipakai semua `error.tsx`) |
| `tests/fixtures/api/*.json` | Sampel respons asli backend |

---

## Fase A — Fondasi

### Task 1: API client, model galat, dan konfigurasi

**Files:**
- Create: `src/lib/api/client.ts`, `src/lib/api/client.test.mjs`, `.env.example`
- Modify: `next.config.ts`

**Interfaces:**
- Produces:
  ```ts
  export const REPORT_TAG = "report";
  export type ApiErrorKind = "http" | "timeout" | "network" | "invalid_response" | "config";
  export class ApiError extends Error {
    kind: ApiErrorKind; status: number; // 0 jika bukan galat HTTP
    fieldErrors: Record<string, string[]>;
  }
  export interface ApiRequest<T> {
    path: string;                       // "/v1/public/summary"
    schema: z.ZodType<T>;               // memvalidasi SELURUH body JSON
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    query?: Record<string, string | number | boolean | null | undefined>;
    body?: Record<string, unknown> | FormData;
    token?: string;
    timeoutMs?: number;                 // default 10_000
  }
  export function apiFetch<T>(req: ApiRequest<T>): Promise<T>;
  export function getApiErrorMessage(error: unknown): string;
  ```

Aturan `apiFetch`:
- URL = `process.env.API_BASE_URL` (tanpa garis miring di akhir) + `path` + query. Nilai `null`, `undefined`, dan `""` dibuang. Kalau env tidak ada, lempar `ApiError("config")`.
- Header `Accept: application/json`. `Authorization: Bearer` kalau ada token. `Content-Type: application/json` hanya untuk body objek biasa (bukan FormData).
- Cache: GET tanpa token pakai `next: { revalidate: 300, tags: [REPORT_TAG] }`. Selain itu `cache: "no-store"`.
- `signal: AbortSignal.timeout(timeoutMs)`. `TimeoutError` jadi kind `timeout`, rejection lain jadi kind `network`.
- `!res.ok`: parse JSON secara aman, lalu `ApiError("http", status, json.message ?? "Permintaan gagal", json.errors ?? {})`.
- `res.ok` tapi `schema.safeParse` gagal: kind `invalid_response`, plus `console.error(path, issues)` di server.

`ApiError.message` dan `fieldErrors` dari backend hanya untuk logika dan log server, tidak pernah untuk UI. Pesan `getApiErrorMessage` (salin persis, ini satu-satunya katalog galat umum):
- timeout atau network: `"Server data sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi."`
- 401: `"Sesi Anda telah berakhir. Silakan masuk kembali."`
- 403: `"Anda tidak memiliki akses ke halaman ini."`
- 404: `"Data yang dicari tidak ditemukan."`
- 409: `"Data sudah berubah. Muat ulang halaman lalu coba lagi."`
- 422: `"Data yang dikirim belum sesuai. Periksa kembali isian Anda."`
- 429: `"Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."`
- selain itu (5xx, `invalid_response`, `config`, non-`ApiError`): `"Terjadi kendala pada sistem. Coba lagi beberapa saat lagi."`

- [ ] **Step 1: Tulis test yang gagal** di `client.test.mjs`. Stub `globalThis.fetch = async (url, init) => …`, set `process.env.API_BASE_URL = "https://api.test/api/"`:
  - `builds URL with query and drops empty values`: `apiFetch({path:"/v1/public/summary", query:{rw:"01", rt:null, from:"", limit:5}, schema})` → url yang ditangkap `=== "https://api.test/api/v1/public/summary?rw=01&limit=5"`.
  - `public GET is cached 300s with report tag`: `init.next` deepEqual `{ revalidate: 300, tags: ["report"] }`, `init.headers.Authorization === undefined`.
  - `token GET is no-store with Bearer`: `init.cache === "no-store"`, `Authorization === "Bearer abc"`.
  - `422 becomes ApiError with fieldErrors`: body `{"message":"Tanggal akhir tidak boleh lebih awal daripada tanggal awal.","errors":{"to":["Tanggal akhir tidak boleh lebih awal daripada tanggal awal."]}}` status 422 → `kind "http"`, `status 422`, `fieldErrors.to[0]` sama dengan pesan itu.
  - `schema mismatch becomes invalid_response`: respons `{success:true}` dengan schema yang mewajibkan `data` → `kind "invalid_response"`.
  - `timeout becomes kind timeout`: fetch me-reject `new DOMException("x","TimeoutError")` → `kind "timeout"`, `getApiErrorMessage(e)` sama dengan pesan timeout di atas.
  - `missing API_BASE_URL becomes config`.
  - `getApiErrorMessage maps every status` (401, 403, 404, 409, 422, 429, 500, `new Error("x")`) ke string di atas.
  - `getApiErrorMessage never leaks backend text`: `new ApiError("http", 422, "SQLSTATE[23000]: Integrity constraint", {username:["The username has already been taken."]})` → hasilnya tidak mengandung `"SQLSTATE"` maupun `"username"`.
- [ ] **Step 2:** `node --test src/lib/api/client.test.mjs`. Expected: FAIL (modul belum ada).
- [ ] **Step 3: Implementasi `client.ts`** sesuai aturan di atas. Field class dideklarasikan biasa dan diisi di constructor (tanpa parameter properties).
- [ ] **Step 4:** Tambah `experimental: { serverActions: { bodySizeLimit: "11mb" } }` di `next.config.ts` (10 MB berkas + overhead multipart). Buat `.env.example` berisi `API_BASE_URL=https://<tunnel>.trycloudflare.com/api`. Lalu buat `.env.local` lokal (sudah di-ignore) dengan URL tunnel aktif.
- [ ] **Step 5:** `node --test src/lib/api/client.test.mjs` PASS, lalu `npm run lint` dan `npx tsc --noEmit` nol error.
- [ ] **Step 6: Commit** `feat(api): tambah apiFetch tervalidasi zod dengan cache dan timeout`

### Task 2: Skema zod respons laporan + fixture asli

**Files:**
- Create: `src/lib/api/report-schemas.ts`, `src/lib/api/report-schemas.test.mjs`, `tests/fixtures/api/*.json`

**Interfaces:**
- Produces (semua `export`):
  ```ts
  kgNumber            // z.union([z.number(), z.string()]).transform(Number).pipe(z.number().finite())
  envelope(data, meta?) // z.object({ success: z.boolean(), message: z.string(), data: data.nullable(), meta: meta ?? z.unknown() })
  sourceMetaSchema    // {available, dataset_type, period_start|null, period_end|null, source_updated_at|null, received_at|null, published_at|null, source_updated_at_known, coverage?: {status}}
  regionSchema        // {level: "kelurahan"|"rw"|"rt", label, rw?: string, rt?: string}
  INDICATOR_KEYS      // ["houses_sorting","houses_processing","households_sorting","households_processing","residents_sorting","residents_processing"] as const
  type IndicatorKey
  indicatorValueSchema // {numerator, denominator, percent: number|null, available}
  participationRegionSchema // {region, counts{houses_total…residents_processing}, indicators: Record<IndicatorKey, indicatorValue>, complete, rt_count, expected_rt_count}
  gempolinTotalsSchema // {request_count, processed_request_count, verified_weight_kg: kgNumber, processed_weight_kg: kgNumber, missing_processed_request_count, composition?: compositionItem[]}
  compositionItemSchema // {waste_type, category: "organik"|"non_organik"|"other", request_count, verified_weight_kg, processed_weight_kg, verified_weight_percent|null, processed_weight_percent|null}
  regionsResponseSchema, summaryResponseSchema, demographyResponseSchema, mapResponseSchema,
  gempolinSummaryResponseSchema, gempolinTrendResponseSchema, gempolinByRegionResponseSchema,
  gempolinCompareResponseSchema, freshnessResponseSchema, bankSampahResponseSchema, sourcesStatusResponseSchema
  // plus tipe z.infer: RegionsResponse, SummaryResponse, …, SourcesStatusResponse, ParticipationRegion, GempolinTotals
  ```
  Bentuk detail mengikuti fixture (respons asli). Admin compare dan sources/status mengikuti OpenAPI.
  `mapResponseSchema.data` = `{ regions: participationRegionSchema[], geojson: mapGeoJsonSchema.nullable() }` dengan:
  ```ts
  mapGeoJsonSchema  // { type: "FeatureCollection", features: z.array(mapFeatureSchema) }
  mapFeatureSchema  // { type: "Feature", properties: { region: { rw: string, rt: string } },
                    //   geometry: z.discriminatedUnion("type", [
                    //     { type: "Polygon", coordinates: number[][][] },
                    //     { type: "MultiPolygon", coordinates: number[][][][] } ]) }
  type MapGeoJson = z.infer<typeof mapGeoJsonSchema>
  ```
  Properti fitur selain `region.rw`/`region.rt` (counts, indicators, classification yang dobel dengan `regions`) dibuang oleh strip, jadi payload ke klien kira-kira hanya geometri. `meta` peta memuat `geometry_available: boolean`.

- [ ] **Step 1: Ambil fixture asli.** Di Git Bash (kalau DNS lokal gagal resolve tunnel, tambahkan `--resolve <host>:443:<ip>`, IP diambil dari `nslookup <host> 1.1.1.1`):
  ```bash
  B="$API_BASE_URL/v1/public"; F=tests/fixtures/api; mkdir -p $F
  for p in regions summary demography/participation gempolin/summary gempolin/trend gempolin/by-region data-freshness bank-sampah/summary "gempolin/by-region?level=rt" "gempolin/trend?grain=daily&from=2026-11-01&to=2026-11-30" "demography/participation?level=rt" participation/map; do
    curl -sS -H 'Accept: application/json' "$B/$p" -o "$F/public-$(echo "$p" | tr '/?=&' '----').json"; done
  ```
  Fixture peta (sekitar 200 KB) disimpan utuh beserta geojson-nya, karena dipakai test pencocokan fitur di Task 7.
  Tulis manual `tests/fixtures/api/admin-sources-status.json` dan `admin-gempolin-compare.json` mengikuti bentuk OpenAPI. Satu sumber `gempolin_recap` available dengan `latest_attempt {batch_id:12,status:"published",valid_rows:849,flagged_rows:3,rejected_rows:1,received_at:"2026-12-09T18:03:55+00:00"}`, satu `demography_snapshot` available, satu `bank_sampah` tidak available dengan `latest_attempt: null`.
- [ ] **Step 2: Tulis test yang gagal:**
  - `every public fixture parses`: setiap `public-*.json` lolos `safeParse` skemanya masing-masing.
  - `kg strings become numbers`: `summaryResponseSchema.parse(fx).data.gempolin.verified_weight_kg === 23357.935`.
  - `map geojson keeps only geometry and region code`: parse fixture peta → `result.data.regions.length === 67`, `result.data.geojson.features.length === 67`, `Object.keys(result.data.geojson.features[0].properties)` deepEqual `["region"]`, `Object.keys(...properties.region)` deepEqual `["rw","rt"]`, dan `JSON.stringify(result).length` lebih kecil dari ukuran fixture mentah.
  - `private fields are stripped (BR-01)`: region yang disuntik `nama_warga:"X"` → hasil parse tidak punya key `nama_warga`.
  - `null percent is allowed`: indikator `{numerator:0, denominator:0, percent:null, available:false}` lolos.
  - `bank sampah null data parses`: `bankSampahResponseSchema.parse(fx).data === null`.
- [ ] **Step 3:** `node --test src/lib/api/report-schemas.test.mjs`. Expected: FAIL.
- [ ] **Step 4: Implementasi `report-schemas.ts`.** Pakai `z.object` (strip, default zod v4), bukan `looseObject`.
- [ ] **Step 5:** test PASS, lint, tsc.
- [ ] **Step 6: Commit** `feat(api): skema zod respons laporan dengan fixture asli`

### Task 3: Fetcher laporan

**Files:**
- Create: `src/lib/api/report.ts`, `src/lib/api/report.test.mjs`

**Interfaces:**
- Consumes: `apiFetch` (Task 1), skema (Task 2).
- Produces:
  ```ts
  export interface ReportQuery {
    rw?: string; rt?: string; from?: string; to?: string;
    grain?: "daily" | "weekly" | "monthly"; level?: "kelurahan" | "rw" | "rt";
    indicator?: IndicatorKey; waste_type?: string; limit?: number;
    sort?: "processed_weight_desc" | "processed_weight_asc" | "verified_weight_desc" | "verified_weight_asc" | "region_asc";
    compare_rw?: string; compare_rt?: string; compare_from?: string; compare_to?: string;
  }
  // token ada → /v1/admin/*, tanpa token → /v1/public/*
  getRegions(): Promise<RegionsResponse>
  getSummary(q: ReportQuery, token?: string): Promise<SummaryResponse>
  getDemographyParticipation(q, token?): Promise<DemographyResponse>
  getParticipationMap(q, token?): Promise<MapResponse>
  getGempolinSummary(q, token?): Promise<GempolinSummaryResponse>
  getGempolinTrend(q, token?): Promise<GempolinTrendResponse>
  getGempolinByRegion(q, token?): Promise<GempolinByRegionResponse>
  getDataFreshness(token?): Promise<FreshnessResponse>
  getBankSampahSummary(token?): Promise<BankSampahResponse>
  getGempolinCompare(q, token: string): Promise<GempolinCompareResponse>  // admin saja
  getSourcesStatus(token: string): Promise<SourcesStatusResponse>          // admin saja
  export function nullOn422<T>(p: Promise<T>): Promise<T | null>  // ApiError 422 → null, galat lain dilempar ulang
  ```
  Nilai `rw` atau `rt` `"all"` dibuang sebelum dikirim.

- [ ] **Step 1: Tulis test yang gagal:**
  - `public summary hits /v1/public without auth`: url diawali `https://api.test/api/v1/public/summary`, tanpa Authorization.
  - `token switches to /v1/admin with Bearer`: `getGempolinSummary({}, "t")` → path `/v1/admin/gempolin/summary`, `Authorization: "Bearer t"`.
  - `rw "all" is not sent`: `getSummary({rw:"all", rt:"all"})` → url tanpa `rw=`.
  - `nullOn422 returns null on 422 and rethrows 500`.
- [ ] **Step 2:** `node --test src/lib/api/report.test.mjs` FAIL. **Step 3:** implementasi. **Step 4:** PASS + lint + tsc.
- [ ] **Step 5: Commit** `feat(api): fetcher laporan publik dan admin`

---

## Fase B — Autentikasi

### Task 4: Sesi cookie, login/logout, proxy, dan guard layout

**Files:**
- Create: `src/lib/auth/schemas.ts`, `src/lib/auth/schemas.test.mjs`, `src/lib/api/action-result.ts`, `src/lib/api/action-result.test.mjs`, `src/lib/auth/session.ts`, `src/lib/auth/dal.ts`, `src/lib/auth/actions.ts`, `src/app/login/actions.ts`, `src/proxy.ts`
- Modify: `src/app/login/page.tsx`, `src/app/login/login-form.tsx`, `src/app/admin/layout.tsx`, `src/app/super-admin/layout.tsx`, `src/layout/app-layout/admin-shell.tsx`, `src/layout/header/user-dropdown/index.tsx`

**Interfaces:**
- Consumes: `apiFetch`, `ApiError`, `getApiErrorMessage` (Task 1).
- Produces:
  ```ts
  // auth/schemas.ts
  // Login hanya cek "wajib diisi": tidak ada aturan panjang/format yang bisa memberi petunjuk tentang kredensial.
  loginSchema: z.object({ username: z.string().trim().min(1, "Username wajib diisi"),
                          password: z.string().min(1, "Kata sandi wajib diisi") })
  type LoginFormData = z.infer<typeof loginSchema>
  LOGIN_FAILED_MESSAGE = "Username atau kata sandi salah."
  loginErrorMessage(error: unknown): string  // ApiError 401/403/422 → LOGIN_FAILED_MESSAGE; selain itu getApiErrorMessage(error)
  userSchema  // {id, name, username, email: string|null, role: string, is_active}
  type SessionUser = z.infer<typeof userSchema>
  loginResponseSchema, meResponseSchema
  homePathForRole(role: string): "/admin" | "/super-admin"   // "superadmin" → "/super-admin", lainnya → "/admin" (A1)
  // api/action-result.ts
  type ActionResult<T = undefined> = { ok: true; message: string; data: T } | { ok: false; message: string; fieldErrors?: Record<string, string>; code?: string }
  // fieldMessages = pesan ramah milik form per field. 422 → hanya field yang ADA di fieldMessages yang diberi pesan
  // (pakai teks dari fieldMessages, bukan teks backend); field lain diabaikan. message selalu dari getApiErrorMessage.
  toActionError(error: unknown, fieldMessages?: Record<string, string>): Extract<ActionResult, { ok: false }>
  // auth/session.ts
  SESSION_COOKIE = "gempolin_session"; getToken(): Promise<string | null>; setToken(t: string): Promise<void>; clearToken(): Promise<void>
  // auth/dal.ts
  getCurrentUser: () => Promise<SessionUser | null>     // React cache(); /v1/auth/me no-store; 401 → null
  requireUser(role: "admin" | "superadmin"): Promise<{ user: SessionUser; token: string }>
  requireToken(): Promise<string>                       // tidak ada cookie → redirect("/login")
  withAuthRedirect<T>(p: Promise<T>): Promise<T>        // ApiError 401 → redirect("/login?expired=1")
  // actions
  login(values: unknown): Promise<ActionResult>   // sukses → redirect(homePathForRole), tidak return
  logout(): Promise<void>
  ```

Keputusan:
- Opsi cookie: `httpOnly: true`, `secure: process.env.NODE_ENV === "production"`, `sameSite: "lax"`, `path: "/"`, tanpa `maxAge` (cookie sesi browser; kedaluwarsa token diurus backend lewat 401).
- `requireUser`: tanpa user → `redirect("/login?expired=1")`. Role tidak cocok → `redirect(homePathForRole(user.role))`.
- `proxy.ts`: `matcher: ["/admin/:path*", "/super-admin/:path*"]`. Tidak ada cookie → `NextResponse.redirect(new URL("/login", req.url))`. Proxy TIDAK mengalihkan `/login`, supaya cookie basi tidak menimbulkan loop.
- `login`: `device_name` = `(await headers()).get("user-agent")?.slice(0, 120) ?? "Gempolin Web"`. Galat apa pun → `{ ok:false, message: loginErrorMessage(e) }` tanpa `fieldErrors`, sehingga form tidak menyorot field username atau sandi secara terpisah. Respons sukses dengan `user.is_active === false` diperlakukan sama: `LOGIN_FAILED_MESSAGE`, token tidak disimpan. `redirect()` dipanggil di luar `try`.
- `logout`: panggil `POST /v1/auth/logout` dengan galat diabaikan, lalu `clearToken()`, lalu `redirect("/login")`.

- [ ] **Step 1: Tulis test yang gagal** (`auth/schemas.test.mjs`, `action-result.test.mjs`):
  - `loginSchema rejects empty fields with Indonesian messages`: `{username:"  ", password:""}` → issue `username` = `"Username wajib diisi"`, `password` = `"Kata sandi wajib diisi"`.
  - `homePathForRole`: `"superadmin"` → `"/super-admin"`, `"admin"` → `"/admin"`.
  - `toActionError uses form-owned field messages`: `toActionError(new ApiError("http", 422, "The given data was invalid.", {username:["The username has already been taken."], foo:["x"]}), {username:"Username sudah digunakan."})` → `{ok:false, message:"Data yang dikirim belum sesuai. Periksa kembali isian Anda.", fieldErrors:{username:"Username sudah digunakan."}}` (tanpa `foo`, tanpa teks backend).
  - `toActionError hides technical messages`: `new Error("ECONNRESET")` → message `"Terjadi kendala pada sistem. Coba lagi beberapa saat lagi."`. ApiError 401 → pesan sesi berakhir.
  - `loginErrorMessage never says which field is wrong`: ApiError 401, 403 (akun nonaktif), dan 422 `{username:["Username tidak terdaftar"]}` → ketiganya `"Username atau kata sandi salah."`. ApiError 429 → pesan "Terlalu banyak percobaan…". Timeout → pesan server tidak dapat dihubungi.
- [ ] **Step 2:** `node --test src/lib/auth/schemas.test.mjs src/lib/api/action-result.test.mjs` FAIL.
- [ ] **Step 3:** Implementasi `auth/schemas.ts` dan `api/action-result.ts`. Test PASS.
- [ ] **Step 4:** Implementasi `session.ts`, `dal.ts`, `auth/actions.ts`, `app/login/actions.ts`, dan `proxy.ts` sesuai keputusan di atas.
- [ ] **Step 5: Login form.** `login/page.tsx` menjadi `async`, membaca `searchParams` (Promise), lalu meneruskan `expired={sp.expired === "1"}`. `login-form.tsx` memakai `useForm<LoginFormData>({ resolver: zodResolver(loginSchema) })`, galat zod "wajib diisi" per field di bawah input, satu banner `role="alert"` untuk `result.message` (tanpa menandai field mana pun), field sandi dikosongkan setelah gagal, dan banner amber `"Sesi Anda telah berakhir. Silakan masuk kembali."` kalau `expired`. Submit lewat `startTransition(async () => { const r = await login(values); if (!r.ok) … })`. Tombol `disabled={isPending}` berlabel "Memproses…" saat pending. Fokus Enter ke password tetap dipertahankan.
- [ ] **Step 6: Guard layout.** `admin/layout.tsx` menjadi `async`: `const { user } = await requireUser("admin")`, lalu `<AdminShell user={{ name: user.name, username: user.username, role: user.role }}>`. `super-admin/layout.tsx` sama dengan `"superadmin"`. `AdminShell` dan `user-dropdown` menerima prop `user` untuk nama dan role, dan tombol keluar menjadi `<form action={logout}><button type="submit">…`.
- [ ] **Step 7:** lint + tsc nol error.
- [ ] **Step 8: Manual — login nyata.** `npm run dev`, login dengan kredensial dari tim backend. Cek di DevTools → Application → Cookies: `gempolin_session` ber-flag HttpOnly. Catat `role` asli dari respons `/auth/me`. Kalau beda dari A1, perbarui `homePathForRole` dan test-nya. Coba username salah, lalu username benar dengan sandi salah: kedua kasus menampilkan teks yang identik dan tidak ada field yang disorot.
- [ ] **Step 9: Manual — sesi.** Hapus cookie lalu buka `/admin`: harus diarahkan ke `/login`. Ubah nilai cookie jadi `x` lalu buka `/admin`: harus diarahkan ke `/login?expired=1` dengan banner, tanpa loop. Login admin lalu buka `/super-admin`: harus diarahkan ke `/admin`.
- [ ] **Step 10: Commit** `feat(auth): login Sanctum via cookie HttpOnly, proxy, dan guard role`

---

## Fase C — Halaman Publik

### Task 5: Filter publik dari URL

**Files:**
- Create: `src/lib/filters/public-filter.ts`, `src/lib/filters/public-filter.test.mjs`
- Modify: `src/types/public-dashboard.ts`

Task ini hanya membuat modul baru. `public-dashboard-service.ts` lama dan test-nya TIDAK disentuh dan tetap hijau. Task 6 yang menghapus versi lama dan memindahkan importer.

**Interfaces:**
- Produces:
  ```ts
  export type SearchParams = Record<string, string | string[] | undefined>;
  DEFAULT_PUBLIC_FILTER: PublicFilterState  // periodMode "semua", rw "all", rt "all", objek "rumah", aktivitas "memilah", field tanggal ""
  parsePublicFilter(sp: SearchParams): PublicFilterState
  toApiPeriod(f: PublicFilterState): { from?: string; to?: string; grain: "daily" | "monthly" }
  trendWindow(f: PublicFilterState): { from?: string; to?: string }
  publicDateRangeSchema  // z.object({startDate, endDate}) + refine endDate >= startDate
  validatePublicDateRange(start: string, end: string): { valid: boolean; error: string | null }  // dipindah ke sini, isinya pakai publicDateRangeSchema, pesan sama persis
  ```
- Ubah tipe: `PeriodGranularity` ditambah `"semua"`. `rw` dan `rt` menyimpan kode API (`"01"`), label tampil `RW ${rw}`.

Kunci URL: `mode` (semua|harian|mingguan|bulanan|kustom), `tanggal` (YYYY-MM-DD), `minggu` (YYYY-Www), `periode` (YYYY-MM), `dari`, `sampai`, `rw` (`^\d{2}$`), `rt` (`^\d{2}$`), `objek`, `aktivitas`. Setiap field punya skema sendiri dengan `.catch(default)`, jadi satu field rusak tidak menggugurkan field lain. Mode yang field tanggalnya hilang atau rusak jatuh ke `"semua"`. Mode `kustom` dengan `sampai < dari` juga jatuh ke `"semua"`.

Mode `"semua"` (default) berarti tanpa `from`/`to`. Backend mengembalikan seluruh data dan rentangnya ada di `meta.source.period_start/end`. Ini disengaja: default tidak butuh fetch tambahan, jadi tidak ada waterfall.

- [ ] **Step 1: Tulis test yang gagal:**
  - `defaults when URL is empty`: `parsePublicFilter({})` deepEqual `DEFAULT_PUBLIC_FILTER`.
  - `invalid fields fall back per field`: `{rw:"abc", objek:"kk"}` → `rw "all"`, `objek "kk"`.
  - `reversed custom range falls back to semua`: `{mode:"kustom", dari:"2026-11-10", sampai:"2026-11-05"}` → `periodMode "semua"`.
  - `toApiPeriod`: harian `2026-11-03` → `{from:"2026-11-03", to:"2026-11-03", grain:"daily"}`. mingguan `2026-W45` → `{from:"2026-11-02", to:"2026-11-08", grain:"daily"}`. bulanan `2026-02` → `to "2026-02-28"`, bulanan `2028-02` → `to "2028-02-29"`, `grain "monthly"`. semua → `{grain:"monthly"}` tanpa from/to.
  - `trendWindow bulanan 2026-11` → `{from:"2026-06-01", to:"2026-11-30"}`. Mode semua → `{}`.
  - `validatePublicDateRange` mempertahankan dua pesan yang sudah ada (salin assertion dari `public-dashboard-service.test.mjs` baris 25–35).
- [ ] **Step 2:** FAIL. **Step 3:** implementasi. Hitung tanggal dengan aritmetika string/UTC (`Date.UTC`), bukan zona lokal mesin. Minggu ISO dimulai Senin. **Step 4:** PASS + lint + tsc.
- [ ] **Step 5: Commit** `feat(filter): parse filter publik dari URL dengan zod`

### Task 6: P-01 Dashboard Publik

**Files:**
- Modify: `src/lib/public-dashboard-service.ts` (ganti isi), `src/lib/public-dashboard-service.test.mjs` (ganti ke fixture), `src/app/page.tsx`, `src/app/components/public-dashboard/public-dashboard-client-wrapper.tsx`, `src/app/components/public-dashboard/public-filter-panel.tsx`, `src/app/components/public-dashboard/processing-method-chart.tsx`, `src/types/public-dashboard.ts`
- Create: `src/app/loading.tsx`, `src/app/error.tsx`, `src/components/common/data-error-state.tsx`

**Interfaces:**
- Consumes: Task 3 fetchers + `nullOn422`, Task 5 `parsePublicFilter`/`toApiPeriod`/`trendWindow`.
- Produces:
  ```ts
  buildPublicDashboard(input: { summary: SummaryResponse | null; trend: GempolinTrendResponse | null; byRegion: GempolinByRegionResponse | null }, filter: PublicFilterState): PublicDashboardViewModel
  buildPublicOptions(regions: RegionsResponse): PublicDashboardOptions  // availableRws ["01"…"10"], rtsByRw {"01":["01",…]}
  // DataErrorState: interface Props { retry: () => void; title?: string }
  ```
- Ubah tipe `PublicDashboardViewModel.gempolin`: tambah `processingMethodAvailable: boolean`. `rtBreakdown` sekarang berisi region dari `by-region` (level `rw` kalau `filter.rw === "all"`, selain itu `rt`). `PublicDashboardOptions` membuang `availableDates`, `availableWeeks`, dan `availableMonths` (input tanggal bebas, divalidasi zod).

Aturan pemetaan:
- Indikator: `calculateParticipationRate(numerator, denominator)` dari `@/utils` (BR-05/07), bukan `percent` dari API, supaya satu sumber rumus.
- `organikKg` = Σ composition `category "organik"`. `nonOrganikKg` = Σ `"non_organik"`. Kategori yang tidak ada = `0` kalau gempolin available.
- `meta.lastUpdatedWib` = `formatWibDate(source.published_at)`, atau `"-"` kalau null. `isStale` = `coverage?.status === "partial"`.
- `periodLabel` mode semua = `"Seluruh periode (" + formatWibDate(period_start) + " – " + formatWibDate(period_end) + ")"`.
- Input `summary === null` (422) → `hasAnyData: false`, banner "Data tidak tersedia untuk filter yang dipilih." yang sudah ada.

- [ ] **Step 1: Tulis ulang test** `public-dashboard-service.test.mjs` memakai fixture:
  - `maps real summary`: `verifiedWeightKg === 23357.935`, `totalRequests === 849`, `organikKg === 23357.935`, `nonOrganikKg === 0`.
  - `indicator uses BR-05 formula`: `indicators.rumahMemilah.percentage` ≈ 83.797 (2105/2512×100, toleransi 0.001).
  - `zero denominator gives null not 0 (BR-07)`: fixture dengan `houses_total:0` → `percentage === null`.
  - `422 input gives hasAnyData false`.
  - `processing method unavailable when API null`: `processingMethodAvailable === false`, `metodeBreakdown` kosong.
  - `options from regions`: `availableRws.length === 10`, `rtsByRw["01"][0] === "01"`.
  - `trend points come from monthly series`: 7 titik, titik pertama `key "2026-05"`.
- [ ] **Step 2:** FAIL. **Step 3:** implementasi `buildPublicDashboard` dan `buildPublicOptions`. Hapus dari file ini `DEFAULT_PUBLIC_FILTER`, `validatePublicDateRange`, `getPublicDashboardOptions`, `queryPublicDashboardData`, dan semua import mock. Importer lama (`app/page.tsx`, `public-dashboard-client-wrapper.tsx`, `public-filter-panel.tsx`) beralih ke `@/lib/filters/public-filter` di Step 5–7. **Step 4:** PASS.
- [ ] **Step 5: Page.** `page.tsx` menjadi `async ({ searchParams }: { searchParams: Promise<SearchParams> })`. Parse filter, lalu ambil paralel:
  ```ts
  const [regions, summary, trend, byRegion] = await Promise.all([
    getRegions(),
    nullOn422(getSummary({ rw, rt, ...period })),
    nullOn422(getGempolinTrend({ rw, rt, grain: "monthly", ...trendWindow(filter) })),
    nullOn422(getGempolinByRegion({ rw, level: rw === "all" ? "rw" : "rt", ...period })),
  ]);
  ```
  Teruskan `viewModel`, `options`, dan `filter` ke client wrapper.
- [ ] **Step 6: Client wrapper.** Hapus `useState`/`useMemo` filter dan import mock. Filter datang dari prop. `onChangeFilter` menulis ke URL lewat `useDashboardFilters().setFilters` (kunci di Task 5), dengan nilai default dihapus dari URL. Bungkus konten dengan `aria-busy={isPending}` dan `cn(isPending && "opacity-60 transition-opacity")`. UI lama tetap tampil selama transisi, tidak ada skeleton yang berkedip.
- [ ] **Step 7: Filter panel.** Ganti opsi tanggal/minggu/bulan berbasis mock dengan `<input type="date">`, `type="week"`, dan `type="month"`. Rentang kustom divalidasi `publicDateRangeSchema` sebelum `setFilters`. Galat tampil di bawah input dan URL tidak berubah. Label wilayah `RW ${rw}` / `RT ${rt}`. `processing-method-chart.tsx` menerima `available` dan menampilkan state "Data metode pengolahan belum tersedia dari sumber" kalau false.
- [ ] **Step 8: Loading dan error.** `src/app/loading.tsx`: skeleton dengan tinggi sama dengan kartu dan grafik (cegah CLS). `data-error-state.tsx`: ikon `AlertIcon`, judul "Data belum dapat dimuat", teks tetap "Server data sedang tidak dapat dihubungi atau terjadi kesalahan. Coba lagi beberapa saat lagi.", dan tombol "Coba Lagi" yang memanggil `retry`. `error.message` sengaja tidak ditampilkan (NFR-22; Next juga menyamarkannya di produksi). `src/app/error.tsx` (`"use client"`, props `{ error, retry }`) merender `<DataErrorState retry={retry} />`.
- [ ] **Step 9:** lint + tsc. **Manual:** buka `/`, ganti RW. Di tab Network harus ada satu request RSC per perubahan dan tidak ada request browser ke domain backend. Buka `/?rw=99`: banner kosong, bukan halaman error. Matikan internet atau ganti `API_BASE_URL` ke host ngawur lalu muat ulang: muncul `DataErrorState` dalam ≤ 10 detik.
- [ ] **Step 10: Commit** `feat(publik): dashboard publik memakai API dengan filter di URL`

### Task 7: P-02 Peta Partisipasi

**Files:**
- Create: `src/lib/spatial-service.ts`, `src/lib/spatial-service.test.mjs`, `src/app/peta-partisipasi/loading.tsx`, `src/app/peta-partisipasi/error.tsx`
- Modify: `src/app/peta-partisipasi/page.tsx`, `src/app/peta-partisipasi/components/spatial-page-client.tsx`, `src/app/peta-partisipasi/components/spatial-drawer.tsx` (sumber laporan RT), `src/app/peta-partisipasi/components/spatial-map-canvas.tsx`, `src/app/peta-partisipasi/components/spatial-map-inner.tsx`, `src/types/spatial.ts`

**Interfaces:**
- Consumes: `getParticipationMap` (Task 3), `ParticipationRegion` (Task 2).
- Produces:
  ```ts
  INDICATOR_TO_API: Record<ParticipationIndicatorKey, IndicatorKey>  // rumah_memilah→houses_sorting, rumah_mengolah→houses_processing, kk_*→households_*, warga_*→residents_*
  toGeoCode(prefix: "RT" | "RW", code: string): string                // ("RT","1") → "RT 001"
  toParticipationRecords(regions: ParticipationRegion[]): RtParticipationRecord[]  // hanya level "rt"
  getRwList(records: RtParticipationRecord[]): string[]
  getSpatialParticipationList(records, params: { indicator; rw?; search?; classes? }): SpatialSummaryItem[]
  getRtFullReport(records, rt: string, rw: string): RtFullReport | null
  type RtFeatureCollection = { type: "FeatureCollection"; features: { type: "Feature"; properties: RtFeatureProperties; geometry: MapGeoJson["features"][number]["geometry"] }[] }
  toRtFeatureCollection(geojson: MapGeoJson): RtFeatureCollection  // properties → { OBJECTID: index + 1, RT: toGeoCode("RT", rt), RW: toGeoCode("RW", rw) }
  ```
- Ubah tipe: `RtParticipationRecord` ditambah `totals: { rumah: number; kk: number; warga: number }`.
- `SpatialMapCanvas` dan `SpatialMapInner` menerima prop baru `geojson: RtFeatureCollection`. Konstanta `GEOJSON_URL` dihapus dan `addSource({ type: "geojson", data: geojson, promoteId: "OBJECTID" })` dipakai di kedua tempat (baris 134 dan 435). Logika pencocokan `props.RT`/`props.RW` tidak berubah, karena mapper sudah menghasilkan format yang sama dengan file statis lama.

Keputusan data peta: geometri berasal dari backend (`data.geojson`), bukan `public/data/gempolsari-rt.geojson`. Page mengambil `getParticipationMap({ level: "rt" })` satu kali (di-cache 300 detik, tag `report`) tanpa parameter indikator. Setiap region sudah memuat keenam indikator, jadi ganti indikator, RW, cari, dan kelas semuanya diturunkan di klien tanpa fetch ulang, dan geometri tidak dikirim ulang. Kelas warna memakai `getParticipationClass` lokal (palet BR-08 satu sumber). Kalau `meta.geometry_available === false` atau `data.geojson === null`, halaman langsung ke tampilan tabel, tombol "Peta" dinonaktifkan, dan muncul catatan `"Peta wilayah belum tersedia. Data ditampilkan dalam bentuk tabel."`.

- [ ] **Step 1: Tulis test yang gagal:**
  - `maps API codes to geojson codes`: region pertama fixture → `rt "RT 001"`, `rw "RW 001"`, `indicators.rumah_memilah` deepEqual `{numerator:27, denominator:40}`.
  - `every region has a matching backend feature`: `toRtFeatureCollection(fixture.data.geojson)` → 67 fitur, `OBJECTID` unik 1..67, dan set `${RW}|${RT}` dari properti fitur sama persis dengan set `${rw}|${rt}` dari `toParticipationRecords(fixture.data.regions)`.
  - `feature properties match the map contract`: fitur pertama punya properties deepEqual `{OBJECTID:1, RT:"RT 001", RW:"RW 001"}` (sesuaikan dengan urutan fixture) dan `geometry.type` bernilai `"Polygon"` atau `"MultiPolygon"`.
  - `class filter`: `getSpatialParticipationList(records, {indicator:"rumah_memilah", classes:[5]})` hanya berisi item dengan `participationClass === 5`.
  - `zero denominator gives null class and percentage`.
  - `full report totals`: `getRtFullReport(records, "RT 001", "RW 001").demographics.totalRumah === 40`.
- [ ] **Step 2:** FAIL. **Step 3:** implementasi. Pindahkan logika `getRwList`, `getSpatialParticipationList`, dan `getRtFullReport` dari `src/data/mock/spatial-participation.ts` dengan menambah parameter `records`. **Step 4:** PASS.
- [ ] **Step 5: Page dan client.** `page.tsx` menjadi `async`, `const map = await getParticipationMap({ level: "rt" })`, lalu `<SpatialPageClient records={toParticipationRecords(map.data?.regions ?? [])} geojson={map.data?.geojson ? toRtFeatureCollection(map.data.geojson) : null} />`. Client mengganti import mock dengan fungsi `spatial-service` yang diberi `records`, dan meneruskan `geojson` ke `SpatialMapCanvas` (atau fallback tabel kalau `null`). `searchParams.search` dipotong `.trim().slice(0, 50)`. `loading.tsx` memakai skeleton peta yang sudah ada di `spatial-map-canvas`. `error.tsx` memakai `DataErrorState`.
- [ ] **Step 6:** lint + tsc. **Manual:** poligon RT tampil dari data backend (cek di Network: tidak ada request ke `/data/gempolsari-rt.geojson`). Ganti indikator, RW, dan kelas tidak memicu request baru. Payload RSC awal berisi koordinat tapi tidak berisi `"indicators"` di dalam fitur geojson.
- [ ] **Step 7: Commit** `feat(peta): peta partisipasi memakai data dan geometri dari API`

---

## Fase D — Admin Kelurahan

Pola semua page admin: `const token = await requireToken();` lalu `Promise.all([...].map(withAuthRedirect))`, lalu fungsi `build*` murni, lalu client component. Setiap folder halaman mendapat `error.tsx` yang memakai `DataErrorState`. Satu `src/app/admin/loading.tsx` dipakai bersama.

### Task 8: A-02 Dashboard Admin

**Files:**
- Create: `src/lib/admin-dashboard-service.ts`, `src/lib/admin-dashboard-service.test.mjs`, `src/app/admin/loading.tsx`, `src/app/admin/error.tsx`
- Modify: `src/app/admin/page.tsx`

**Interfaces:**
- Consumes: `getSummary`, `getSourcesStatus`, `getDemographyParticipation`, `getGempolinByRegion` dengan token.
- Produces:
  ```ts
  buildAdminDashboard(input: { summary: SummaryResponse; sources: SourcesStatusResponse; demographyRt: DemographyResponse; gempolinRt: GempolinByRegionResponse }): { metrics: OperationalMetrics; statuses: DataSourceStatus[]; rows: RtMonitoringRow[] }
  ```

Aturan:
- `flaggedRowsCount` dan `rejectedRowsCount` = Σ `latest_attempt` semua sumber.
- `lastImportDate` = `received_at` terbaru (ISO), atau `"-"`.
- `statuses`: `gempolin_recap` → `"gempolin"`, `demography_snapshot` → `"demografi"`, `bank_sampah` dilewati. `status` = `active.available ? "terkini" : "perlu_diperbarui"`. `recordCount` = `latest_attempt?.valid_rows ?? 0`. `syncResult` = `latest_attempt?.status ?? "-"`.
- `rows`: gabungkan RT demografi dan RT gempolin dengan kunci `${rw}-${rt}`.
- `statusKualitas`: `houses_total === 0` → `"kosong"`, `!complete` → `"ditandai"`, selain itu `"lengkap"`.
- `partisipasi*Pct` memakai `calculateParticipationRate`.
- `gempolinRequests` dan `gempolinProcessedKg` = `null` kalau RT tidak ada di data gempolin.

- [ ] **Step 1: Test gagal:** `metrics.flaggedRowsCount === 3` dan `rejectedRowsCount === 1` (fixture sources). `statuses.length === 2`. Jumlah `rows` sama dengan jumlah RT fixture demografi. RT tanpa data gempolin punya `gempolinRequests === null`. `statusKualitas "kosong"` untuk `houses_total:0`.
- [ ] **Step 2:** FAIL. **Step 3:** implementasi. **Step 4:** PASS.
- [ ] **Step 5: Page:** ambil empat fetch paralel `getSummary({}, t)`, `getSourcesStatus(t)`, `getDemographyParticipation({level:"rt"}, t)`, `getGempolinByRegion({level:"rt"}, t)`, lalu teruskan hasil `buildAdminDashboard` ke komponen yang ada. Hapus import mock.
- [ ] **Step 6:** lint + tsc + manual buka `/admin`. **Step 7: Commit** `feat(admin): dashboard admin memakai API`

### Task 9: A-04 Demografi

**Files:**
- Create: `src/lib/demografi-service.ts`, `src/lib/demografi-service.test.mjs`, `src/app/admin/demografi/error.tsx`
- Modify: `src/app/admin/demografi/page.tsx`, `src/app/admin/demografi/demografi-client.tsx`
- Delete: `src/app/admin/demografi/mock-data.ts`

**Interfaces:**
- Consumes: `getParticipationMap` (token, jadi `/v1/admin/participation/map`), `toParticipationRecords`, `toRtFeatureCollection`, `getSpatialParticipationList` (Task 7).
- Produces:
  ```ts
  buildDemografiDataset(rtRegions: ParticipationRegion[], source: z.infer<typeof sourceMetaSchema>): DemografiDataset
  ```

Satu fetch `getParticipationMap({ level: "rt" }, token)` dipakai untuk tiga hal: tabel hierarki (`buildDemografiDataset`), statistik peta (`toParticipationRecords`), dan geometri peta (`toRtFeatureCollection`). Region peta memuat counts dan keenam indikator, sama dengan endpoint demografi. Metrik RW = Σ RT, metrik kelurahan = Σ semua RT, karena menjumlah pembilang dan penyebut memenuhi BR-06. `label` = `"Snapshot terbaru · diterima " + formatWibDate(source.received_at)`. ID: `rw-01` dan `rw-01-rt-01`.

- [ ] **Step 1: Test gagal:**
  - `groups RT under RW`: jumlah `daftarRw` = 10, total RT = 67.
  - `BR-06 sums not averages`: dua RT sintetis (rumah memilah 10/20 dan 1/80) → `summary.rumah` deepEqual `{terdata:100, memilah:11, mengolah:…}` dan `calculateParticipationRate(11,100) === 11`.
- [ ] **Step 2–4:** FAIL → implementasi → PASS.
- [ ] **Step 5:** page mengambil data, lalu client menerima `dataset`, `records`, dan `geojson` dari prop. Ganti import mock `getSpatialParticipationList` dan teruskan `geojson` ke `SpatialMapCanvas`, dengan fallback tabel sama seperti Task 7. Filter tetap di URL lewat `useDashboardFilters`, dan penyaringan dilakukan di klien tanpa fetch ulang.
- [ ] **Step 6:** lint + tsc + manual. **Step 7: Commit** `feat(admin): demografi memakai API`

### Task 10: A-03 Rekap Gempolin

**Files:**
- Create: `src/lib/gempolin-service.ts`, `src/lib/gempolin-service.test.mjs`, `src/app/admin/gempolin/error.tsx`
- Modify: `src/types/gempolin.ts`, `src/app/admin/gempolin/page.tsx`, `src/app/admin/gempolin/gempolin-client.tsx`, `src/components/shared/gempolin-rt-table/index.tsx`, `src/components/shared/gempolin-daily-table/index.tsx`, `src/components/shared/gempolin-operational-breakdown/index.tsx`
- Delete: `src/app/admin/gempolin/mock-data.ts`

**Interfaces:**
- Consumes: `getGempolinSummary`, `getGempolinTrend` ×2, `getGempolinByRegion`, `getGempolinCompare` dengan token.
- Produces:
  ```ts
  interface GempolinHarianTotal { tanggal: string; requestCount: number; beratTerolah: number; beratVerifikasi: number }
  interface GempolinTotals { requestCount: number; processedRequestCount: number; verifiedKg: number; processedKg: number; missingProcessedCount: number }
  interface GempolinDataset {
    periode: string | null;          // YYYY-MM atau null = seluruh periode
    periodeLabel: string;
    totals: GempolinTotals;
    monthly: GempolinBulananSummary[];
    daily: GempolinHarianTotal[];
    perRt: GempolinRtSummary[];      // tipe dipangkas: hapus organikKg/anorganikKg/residuKg
    composition: GempolinKomposisiSummary[];  // organik→"organik", non_organik→"anorganik", other→"residu"
    comparison: { bandingkan: string; main: GempolinTotals; other: GempolinTotals } | null;
  }
  buildGempolinDataset(input: { summary; monthly; daily; byRegion; compare: GempolinCompareResponse | null }, periode: string | null, bandingkan: string | null): GempolinDataset
  ```
- Hapus dari `src/types/gempolin.ts`: `GempolinHarian`, `GempolinMockData`, `GempolinStatusSummary`, `RequestStatus`, dan `MetodePengolahan`, kalau sudah tidak dipakai setelah task ini.

URL: `periode` (YYYY-MM, opsional) dan `bandingkan` (YYYY-MM, opsional), di-parse zod `.catch(null)`. Tanpa `periode`, semua fetch tanpa from/to (seluruh periode) dan `compare` tidak dipanggil, jadi satu `Promise.all` tanpa waterfall. Dengan `periode` dan `bandingkan`, `compare` dipanggil dengan `from/to` bulan utama dan `compare_from/compare_to` bulan pembanding.

Bagian UI tanpa data API: breakdown metode pengolahan menampilkan state "tidak tersedia dari sumber". Status request menjadi dua batang, "Terolah" (`processed_request_count`) dan "Belum tercatat terolah" (`missing_processed_request_count`).

- [ ] **Step 1: Test gagal:**
  - `totals from summary fixture`: `verifiedKg === 23357.935`.
  - `monthly series`: 7 item, item pertama `periode "2026-05"`, `label "Mei 2026"` (lewat `formatPeriodeLabel`).
  - `daily from daily trend fixture`: item pertama `{tanggal:"2026-11-02", requestCount:10, beratTerolah:339.57, beratVerifikasi:339.57}`.
  - `composition category mapping`: organik → `jenis "organik"`, `persentase 100`.
  - `no periode gives null comparison and full label`: `periodeLabel` diawali `"Seluruh periode"`.
- [ ] **Step 2–4:** FAIL → implementasi → PASS.
- [ ] **Step 5:** wiring page dan client. Hapus `useMemo` yang menyaring mock dan pakai field `GempolinDataset` langsung. Selector periode dan bandingkan menulis ke URL lewat `useDashboardFilters`. Tabel RT membuang tiga kolom komposisi.
- [ ] **Step 6:** lint + tsc + manual (`/admin/gempolin`, lalu `?periode=2026-11&bandingkan=2026-10`). **Step 7: Commit** `feat(admin): rekap gempolin memakai API`

### Task 11: A-07 Sinkronisasi dan Impor Excel

**Files:**
- Create: `src/lib/sinkronisasi-service.ts`, `src/lib/sinkronisasi-service.test.mjs`, `src/lib/import/schemas.ts`, `src/lib/import/schemas.test.mjs`, `src/lib/import/actions.ts`, `src/app/admin/sinkronisasi/error.tsx`
- Modify: `src/types/sinkronisasi.ts`, `src/app/admin/sinkronisasi/page.tsx`, `src/app/admin/sinkronisasi/components/sinkronisasi-client.tsx`, `src/app/admin/sinkronisasi/components/sync-audit-table.tsx`, `src/components/sinkronisasi/import-action-bar.tsx`, `src/components/sinkronisasi/import-dialog.tsx`, `src/app/admin/gempolin/page.tsx`, `src/app/admin/demografi/demografi-client.tsx`
- Delete: `src/components/sinkronisasi/import-file.ts` (isinya pindah ke `import/schemas.ts`; `formatImportFileSize` ikut pindah)

**Interfaces:**
- Produces:
  ```ts
  // import/schemas.ts
  MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024
  DATASET_TYPES = ["gempolin_recap", "demography_snapshot"] as const; type DatasetType
  importUploadSchema   // z.object({ dataset_type: z.enum(DATASET_TYPES), file: z.instanceof(File).refine(...) })
  importConfirmSchema  // z.object({ acknowledge_warnings: z.boolean(), accept_coverage_change: z.boolean() })
  importIssueSchema, importBatchSchema, importBatchResponseSchema (A2)
  type ImportBatch = z.infer<typeof importBatchSchema>
  IMPORT_STATUS_LABEL: Record<string, string> // staged "Menunggu konfirmasi", published "Terbit", rejected "Ditolak", failed "Gagal" (A3); fallback "Diproses"
  ISSUE_SEVERITY_LABEL: Record<string, string> // warning "Peringatan", error "Ditolak"; fallback "Perlu dicek"
  ISSUE_MESSAGES: Record<string, string>       // per issue_code (A6); kosong dulu, diisi setelah daftar kode dari backend
  issueMessage(issue: ImportIssue): string     // ISSUE_MESSAGES[code] ?? "Isi sel ini belum sesuai dengan format template. Periksa kembali lalu unggah ulang."
  COVERAGE_CONFLICT_MESSAGE = "Periode data pada berkas ini berbeda dengan data yang sedang tampil. Centang persetujuan di bawah jika ingin tetap mengganti."
  formatImportFileSize(bytes: number): string   // dipindah apa adanya
  // import/actions.ts ("use server")
  stageImport(formData: FormData): Promise<ActionResult<ImportBatch>>
  getImportBatch(batchId: number): Promise<ActionResult<ImportBatch>>
  confirmImport(batchId: number, values: unknown): Promise<ActionResult<ImportBatch>>  // 409 → { ok:false, code:"coverage_conflict", message }
  // sinkronisasi-service.ts
  buildSinkronisasiDataset(sources: SourcesStatusResponse, nowIso: string): SinkronisasiDataset
  // dipindah apa adanya dari src/data/mock/sinkronisasi-data.ts (dipakai sync-audit-table.tsx)
  AuditLogFilterOptions, filterAuditLogs, clampAuditPage
  ```
  `totalImporBulanIni` = jumlah `latest_attempt.received_at` yang jatuh di bulan WIB dari `nowIso`.
- Ubah tipe: `SyncAuditLogItem.status` menjadi `string` (dirender lewat `IMPORT_STATUS_LABEL`), `namaBerkas` dihapus (tidak ada di API). `ImportActionBarProps.preview` diganti `datasetType: DatasetType`.

Pesan validasi file (salin persis dari `import-file.ts` lama): bukan `.xlsx` → `"Format berkas tidak didukung. Gunakan file Excel (.xlsx)."`. 0 byte → `"Berkas kosong. Pilih file Excel (.xlsx) yang berisi data."`. Lebih dari 10 MB → `"Ukuran berkas melebihi batas maksimal 10 MB."`.

Alur dialog:
1. Pilih berkas, lalu validasi `importUploadSchema` di klien.
2. `stageImport` (server memvalidasi ulang skema yang sama) mengembalikan batch.
3. Tampilkan ringkasan `valid_rows`, `flagged_rows`, `rejected_rows`, plus tabel `issues` (kolom: sheet, baris, kolom, tingkat `ISSUE_SEVERITY_LABEL`, keterangan `issueMessage(issue)`; paginasi 10 baris dengan `@/components/ui/pagination`; dibungkus `overflow-x-auto`). `issue.message` dari backend tidak dirender.
4. Checkbox "Saya memahami peringatan" wajib dicentang kalau `flagged_rows > 0`.
5. `confirmImport`. Kalau hasilnya `code "coverage_conflict"`, tampilkan `COVERAGE_CONFLICT_MESSAGE` dan checkbox `accept_coverage_change`, lalu kirim ulang.
6. Sukses: server memanggil `updateTag(REPORT_TAG)` (`next/cache`, supaya cache publik langsung basi), lalu klien `router.refresh()`.

- [ ] **Step 1: Test gagal** (`import/schemas.test.mjs`, `sinkronisasi-service.test.mjs`):
  - `accepts exactly 10 MB xlsx`: `new File([new Uint8Array(10*1024*1024)], "rekap.xlsx")` lolos.
  - `rejects 10 MB + 1 byte`, `rejects .xls`, `rejects empty file`, masing-masing dengan pesan persis di atas.
  - `rejects unknown dataset_type`.
  - `confirm schema requires booleans`.
  - `issueMessage never shows backend text`: `issueMessage({issue_code:"unknown_code", message:"SQLSTATE…", …})` → teks fallback, tidak mengandung `"SQLSTATE"`.
  - `buildSinkronisasiDataset`: `totalSumber 3`, `sumberMutakhir 2`, `statusSistem "perlu_tindakan"` (ada sumber yang tidak available), dan `logs` berisi 2 item (bank sampah `latest_attempt: null` dilewati).
- [ ] **Step 2–4:** FAIL → implementasi skema, service, dan action → PASS.
- [ ] **Step 5:** wiring page sinkronisasi (`getSourcesStatus`), dialog, dan pemanggil `ImportActionBar` (gempolin → `"gempolin_recap"`, demografi → `"demography_snapshot"`). Tombol unggah dan konfirmasi `disabled` saat pending.
- [ ] **Step 6:** lint + tsc. **Manual:** unggah `.xlsx` kecil yang valid sampai terbit, lalu buka `/`: angka publik sudah baru tanpa menunggu 5 menit. Unggah berkas `.xls` hasil ganti nama: ditolak di klien. Catat bentuk respons stage dan status asli; kalau beda dari A2/A3, perbarui skema dan label.
- [ ] **Step 7: Commit** `feat(admin): sinkronisasi dan impor excel memakai API`

---

## Fase E — Superadmin, Profil, Form Lain

### Task 12: Superadmin — dashboard dan CRUD admin

**Files:**
- Create: `src/lib/superadmin/schemas.ts`, `src/lib/superadmin/schemas.test.mjs`, `src/lib/superadmin/api.ts`, `src/lib/superadmin/actions.ts`, `src/app/super-admin/error.tsx`
- Modify: `src/types/super-admin.ts`, `src/app/super-admin/page.tsx`, `src/app/super-admin/components/super-admin-shell.tsx`, `src/app/super-admin/components/admin-form-modal.tsx`, `src/app/super-admin/components/admin-table.tsx`, `src/app/super-admin/components/delete-confirm-modal.tsx`

**Interfaces:**
- Produces:
  ```ts
  // schemas.ts
  adminSchema  // {id, name, username, email: string|null, role, is_active, created_at|null, updated_at|null}
  type AdminUser = z.infer<typeof adminSchema>   // menggantikan AdminUser lama di types/super-admin.ts
  adminCreateSchema  // name trim 1..255; username trim 3..50; email: "" → null lalu z.email().max(255).nullable(); password min 8; password_confirmation; is_active boolean; refine konfirmasi
  adminUpdateSchema  // tanpa username (BR-12); password dan password_confirmation: "" → null; kalau password terisi → min 8 dan harus sama
  type AdminCreateData, AdminUpdateData
  adminListResponseSchema, adminResponseSchema, superadminDashboardResponseSchema, sessionsResponseSchema, passwordResponseSchema
  // api.ts
  getAdmins(token: string): Promise<AdminUser[]>
  getSuperadminDashboard(token: string): Promise<z.infer<typeof superadminDashboardResponseSchema>["data"]>
  type Session = z.infer<typeof sessionsResponseSchema>["data"]["sessions"][number]  // {id, device_name, is_current_device, logged_in_at|null, last_used_at|null, expires_at|null}
  getSessions(token: string): Promise<Session[]>
  // actions.ts ("use server")
  createAdmin(values: unknown): Promise<ActionResult<AdminUser>>
  updateAdmin(id: number, values: unknown): Promise<ActionResult<AdminUser>>
  deleteAdmin(id: number): Promise<ActionResult>
  ```
  Pesan zod: `"Nama lengkap wajib diisi"`, `"Username minimal 3 karakter"`, `"Username maksimal 50 karakter"`, `"Format email tidak valid"`, `"Kata sandi minimal 8 karakter"`, `"Konfirmasi kata sandi tidak cocok"`.
  ```ts
  ADMIN_FIELD_MESSAGES = {  // dipakai toActionError untuk 422 dari backend
    name: "Nama lengkap belum sesuai.",
    username: "Username sudah digunakan atau belum sesuai.",
    email: "Email sudah digunakan atau belum sesuai.",
    password: "Kata sandi belum memenuhi syarat keamanan.",
    password_confirmation: "Konfirmasi kata sandi tidak cocok",
  }
  ```
  Pesan sukses milik frontend: `"Akun admin berhasil ditambahkan."`, `"Perubahan akun admin berhasil disimpan."`, `"Akun admin berhasil dihapus."`.

- [ ] **Step 1: Test gagal:** `username "ab"` → pesan minimal 3. `email ""` → hasil parse `email === null`. Konfirmasi beda → issue di path `password_confirmation`. `adminUpdateSchema` dengan `password ""` lolos dan hasilnya `password === null`. `adminUpdateSchema` mengabaikan `username` (tidak ada di output).
- [ ] **Step 2–4:** FAIL → implementasi → PASS.
- [ ] **Step 5:** page `Promise.all([getSuperadminDashboard(t), getAdmins(t)].map(withAuthRedirect))`. KPI dari `admin_summary`. Tabel dan shell memakai field snake_case. Kolom kelurahan dan terakhir login dihapus (tidak ada di API); kolom email dan dibuat ditambahkan.
- [ ] **Step 6:** `AdminFormModal` memakai `useForm({ resolver: zodResolver(mode === "create" ? adminCreateSchema : adminUpdateSchema), defaultValues })`. Hapus `useEffect` sinkronisasi dan beri modal `key={adminData?.id ?? "new"}` supaya remount. Action memanggil `toActionError(e, ADMIN_FIELD_MESSAGES)`, lalu client memasang tiap `result.fieldErrors[field]` dengan `setError(field, { message })` dan menampilkan `result.message` di banner form. Submit `disabled={isSubmitting}`. Sukses → tutup modal, toast pesan sukses milik frontend, `router.refresh()`. Hapus admin memakai `deleteAdmin`.
- [ ] **Step 7:** lint + tsc + manual CRUD satu akun uji. **Step 8: Commit** `feat(superadmin): kelola admin memakai API dengan validasi zod`

### Task 13: Profil (Admin dan Superadmin)

**Files:**
- Create: `src/lib/profil-service.ts`, `src/lib/profil-service.test.mjs`
- Modify: `src/app/admin/profil/components/schema.ts`, `change-password-card.tsx`, `active-sessions-card.tsx`, `profil-client.tsx`, `src/app/admin/profil/page.tsx`, `src/app/super-admin/profil/page.tsx`, `src/lib/superadmin/actions.ts`
- Delete: `src/data/mock/profil-data.ts`

**Interfaces:**
- Consumes: `getCurrentUser` (Task 4), `getSessions` (Task 12).
- Produces:
  ```ts
  // schema.ts: field diganti nama API, aturan dan pesan TETAP
  changePasswordSchema  // current_password, new_password, new_password_confirmation, revoke_other_sessions
  // profil-service.ts
  toPersonalInfo(user: SessionUser): PersonalInfo   // location "Kelurahan Gempolsari", bio/phone ""; roleLabel: superadmin → "Superadmin", lainnya → "Admin Kelurahan"
  toDeviceSession(s: Session): DeviceSession        // deviceType: /iPad|Tablet/i → "tablet", /Mobile|Android|iPhone/i → "mobile", lainnya → "desktop"; browser dan location ""; waktu lewat formatWibDate; id String(s.id)
  countOtherSessions(sessions: DeviceSession[]): number  // dipindah apa adanya dari src/data/mock/profil-data.ts
  // revokeSessionById, revokeOtherSessions (versi mock), dan applyPasswordChangeSessions dihapus:
  // profil-client.tsx memakai Server Action lalu router.refresh(), bukan mutasi state lokal
  // superadmin/actions.ts (tambahan)
  changeSuperadminPassword(values: unknown): Promise<ActionResult<{ revoked_other_sessions_count: number }>>
    // toActionError(e, { current_password: "Kata sandi saat ini tidak sesuai.", new_password: "Kata sandi baru belum memenuhi syarat keamanan." })
    // sukses: "Kata sandi berhasil diperbarui." (+ " N sesi di perangkat lain telah dikeluarkan." bila N > 0)
  revokeSession(tokenId: number): Promise<ActionResult>
  revokeOtherSessions(): Promise<ActionResult<{ revoked_count: number }>>
  ```
- `ProfilClient` mendapat prop `canManageSecurity: boolean`. Kalau false (Admin Kelurahan, A5), kartu sandi dan sesi diganti catatan "Penggantian kata sandi dan pengelolaan sesi Admin Kelurahan dilakukan oleh Superadmin." `AdminInfoCard` menampilkan `-` untuk field kosong. `AdminAddressCard` tidak dirender (tidak ada di API).

- [ ] **Step 1: Test gagal:** `changePasswordSchema` dengan konfirmasi beda → issue di path `new_password_confirmation`. Sandi baru sama dengan sandi lama → issue di path `new_password`. `toDeviceSession({device_name:"Mozilla/5.0 (iPhone…)", is_current_device:true,…}).deviceType === "mobile"`. `toPersonalInfo` dengan role `"superadmin"` menghasilkan `roleLabel "Superadmin"`.
- [ ] **Step 2–4:** FAIL → implementasi → PASS.
- [ ] **Step 5:** page admin hanya memanggil `getCurrentUser()`. Page superadmin memanggil `Promise.all([getCurrentUser(), getSessions(t)])`. Kartu sandi memakai RHF + zodResolver dengan nama field baru dan memanggil `changeSuperadminPassword`. Kartu sesi memanggil `revokeSession` dan `revokeOtherSessions`, lalu `router.refresh()`.
- [ ] **Step 6:** lint + tsc + manual. **Step 7: Commit** `feat(profil): profil dan keamanan memakai API`

### Task 14: Form artikel ke zod (tanpa API)

**Files:**
- Create: `src/app/admin/aktivitas/components/article-schema.ts`, `src/app/admin/aktivitas/components/article-schema.test.mjs`
- Modify: `src/app/admin/aktivitas/components/article-form-modal.tsx`

**Interfaces:**
- Produces: `articleFormSchema` dengan field `ArticleFormValues` (`content` berupa string di form, dipecah per paragraf saat `onSave` seperti sekarang). `type ArticleFormData = z.infer<typeof articleFormSchema>`.

Pesan dari `validate()` lama (salin persis): title `"Judul aktivitas wajib diisi."`, subtitle `"Sub judul aktivitas wajib diisi."`, location `"Lokasi aktivitas wajib diisi."`, excerpt `"Ringkasan singkat wajib diisi."`, content `"Isi aktivitas wajib diisi."`, coverImage `"Gambar sampul utama wajib diunggah."`. Semua field string `.trim().min(1, …)`. `category` dari `z.enum` empat kategori. `galleryImages` berupa `z.array(z.string())`.

- [ ] **Step 1: Test gagal:** objek kosong (semua `""`) menghasilkan keenam pesan di atas di path masing-masing. Objek lengkap lolos.
- [ ] **Step 2–4:** FAIL → implementasi → PASS.
- [ ] **Step 5:** modal memakai RHF + zodResolver. Hapus `validate()`, state `errors`, dan `useState` per field. Cover dan galeri tetap lewat `setValue`.
- [ ] **Step 6:** lint + tsc. **Step 7: Commit** `refactor(aktivitas): validasi form artikel dengan zod`

### Task 15: Bersih-bersih mock dan verifikasi akhir

**Files:**
- Delete: file di `src/data/mock/` yang tidak lagi diimpor (cek dengan `grep -rn "data/mock/<nama>" src`). `articles-data.ts` tetap ada.
- Modify: `src/data/mock/spatial-participation.ts` (hapus kalau sudah tidak diimpor)

- [ ] **Step 1:** Untuk tiap file di `src/data/mock/`: kalau `grep -rln "data/mock/<nama>" src --include=*.ts --include=*.tsx` kosong, hapus file itu beserta test-nya kalau ada.
- [ ] **Step 2:** `grep -rn "mock" src/app src/lib --include=*.tsx --include=*.ts` hanya boleh menyisakan artikel. Kalau `grep -rn "gempolsari-rt.geojson" src` kosong, hapus `public/data/gempolsari-rt.geojson` (geometri sudah dari backend).
- [ ] **Step 2b:** Pastikan tidak ada teks backend yang dirender: `grep -rnE "\.message\b" src/app src/components --include=*.tsx` hanya boleh mengenai `result.message` (dari `ActionResult`, yang isinya selalu milik frontend). Tidak boleh ada `error.message`, `issue.message`, atau `json.message`.
- [ ] **Step 3: Verifikasi penuh:**
  ```bash
  npm run lint && npx tsc --noEmit && node --test src/lib/**/*.test.mjs src/lib/*.test.mjs src/app/admin/aktivitas/components/*.test.mjs
  ```
  Expected: lint dan tsc nol error, semua test PASS.
- [ ] **Step 4: Smoke manual** (`npm run dev`, tab Network):
  - `/`: request ke backend hanya ada di log server, tidak ada di browser. Ganti filter → 1 request RSC, UI lama meredup lalu terganti. Muat ulang dalam 5 menit → respons cepat (cache).
  - `/peta-partisipasi`: ganti indikator, RW, dan kelas → nol request.
  - `/admin` dan semua submenunya, `/super-admin`, dan profil terbuka tanpa error.
  - Logout → `/login`, lalu tombol Back ke `/admin` → kembali ke `/login`.
- [ ] **Step 5: Commit** `chore: hapus data mock yang sudah digantikan API`

---

## Ringkasan Standar Penarikan Data (untuk reviewer)

| Masalah lambat | Pencegahan di plan ini |
|---|---|
| Waterfall fetch | Satu `Promise.all` per page. Default filter tidak butuh fetch tambahan (mode "semua", Task 5/10). |
| Fetch di klien via `useEffect` | Dilarang. Semua fetch di Server Component, filter lewat URL + `startTransition`. |
| Fetch ulang yang tidak perlu | Publik di-cache 300 detik dengan tag `report`, dibuat basi lewat `updateTag` setelah impor. Peta dan demografi menyaring di klien dari satu fetch. |
| Payload besar ke klien | Geojson backend dipangkas oleh zod menjadi geometri + kode RW/RT (properti dobel dibuang) dan hanya dikirim sekali per halaman. Field lain yang tidak dideklarasikan juga dibuang. Mapper hanya mengirim view model. |
| Backend menggantung | `AbortSignal.timeout(10_000)` lalu `error.tsx` dengan "Coba Lagi". |
| Re-render berat | Turunan data dihitung di server (`build*`). Klien hanya menyaring list kecil (67 RT). Chart dan peta tetap `dynamic(..., { ssr: false })`. |
| Bundle membengkak | Import mock dihapus dari komponen klien (`public-dashboard-service` lama ikut ter-bundle ke klien). |
| Layout berkedip | `loading.tsx` hanya untuk navigasi pertama. Transisi filter mempertahankan UI lama dengan `opacity-60`. |
