// Penerjemah JS ringan (ID -> EN) khusus Zona Publik
// Tanpa dependensi eksternal dan tanpa membungkus node React

const EXACT_PHRASES: Record<string, string> = {
  // Header, Footer & Navigasi Publik
  "Kelurahan Gempolsari": "Gempolsari Sub-district",
  "Kelurahan Gempolsari, Kec. Bandung Kulon":
    "Gempolsari Sub-district, Bandung Kulon District",
  "Dashboard": "Dashboard",
  "Peta Partisipasi": "Participation Map",
  "Aktivitas": "Activities",
  "Bantuan & Rumus": "Help & Formulas",
  "Panduan Istilah & Perhitungan": "Terms & Calculation Guide",
  "Penjelasan istilah dan cara penghitungan data pengelolaan sampah di Kelurahan Gempolsari.":
    "Explanation of waste management terms and calculations in Gempolsari Sub-district.",
  "Tingkat Partisipasi Warga": "Resident Participation Rate",
  "Persentase dihitung dari jumlah warga, kepala keluarga (KK), atau rumah yang aktif memilah dan mengolah sampah dibagi dengan total yang terdata di wilayah terkait dikalikan 100%.":
    "Percentage is calculated by dividing active sorting/processing residents, households (KK), or houses by the total registered in the area, multiplied by 100%.",
  "Penghitungan Wilayah (RW & Kelurahan)":
    "Area Aggregation (RW & Sub-district)",
  "Angka capaian pada tingkat RW dan Kelurahan dihitung langsung dari total kumulatif seluruh RT, bukan dari rata-rata persentase antar-RT.":
    "RW and sub-district achievements are calculated from the cumulative sum across all RTs, not the average of RT percentages.",
  "Status Data Tidak Tersedia": "Data Unavailable Status",
  "Jika suatu wilayah belum memiliki data terdata, sistem akan menampilkan keterangan \"Data tidak tersedia\". Angka 0 kg sampah terolah tetap ditampilkan sebagai 0 kg.":
    "When an area has no registered data yet, the system shows \"Data unavailable\". Real 0 kg processed waste is still shown as 0 kg.",
  "Data Pengolahan Sampah": "Waste Processing Data",
  "Menyajikan rekapitulasi sampah terolah melalui fasilitas Gempolin berdasarkan tanggal diolah (WIB).":
    "Presents waste processing recaps via Gempolin facilities based on processing date (WIB).",

  // Dashboard Publik
  "Dashboard Publik": "Public Dashboard",
  "Seluruh Periode": "All Periods",
  "Seluruh periode": "All periods",
  "Semua data tersedia": "All available data",
  "Snapshot terbaru": "Latest snapshot",
  "Periode": "Period",
  "Wilayah": "Area",
  "Fokus Partisipasi": "Participation Focus",
  "Atur Ulang": "Reset",
  "Bulanan": "Monthly",
  "Mingguan": "Weekly",
  "Harian": "Daily",
  "Rentang Tanggal": "Date Range",
  "Pilih tanggal di bawah": "Select dates below",
  "Dari": "From",
  "Sampai": "To",
  "Tanggal akhir tidak boleh lebih awal daripada tanggal awal":
    "End date cannot be earlier than start date",
  "Tanggal awal dan tanggal akhir harus diisi":
    "Start date and end date are required",
  "Semua RW": "All RWs",
  "Semua RT": "All RTs",
  "Rumah": "Houses",
  "KK": "Households",
  "Warga": "Residents",
  "Memilah": "Sorting",
  "Mengolah": "Processing",
  "Data tidak tersedia untuk filter yang dipilih.":
    "No data available for the selected filter.",
  "Partisipasi Warga": "Resident Participation",
  "Partisipasi Pilah & Olah": "Sorting & Processing Participation",
  "Agregasi RW dan Kelurahan dihitung dari total pembilang seluruh RT dibagi total penyebut seluruh RT.":
    "RW and sub-district aggregations are calculated as total RT numerators divided by total RT denominators.",
  "(Σ Pembilang RT / Σ Penyebut RT) × 100%":
    "(Σ RT Numerators / Σ RT Denominators) × 100%",
  "(Jumlah Memenuhi / Total Terdata) × 100%":
    "(Qualified Count / Total Registered) × 100%",
  "(Berat Kategori / Total Sampah Masuk) × 100%":
    "(Category Weight / Total Incoming Waste) × 100%",
  "Partisipasi:": "Participation:",
  "Gempolin:": "Gempolin:",
  "Perlu diperbarui": "Needs update",
  "Rumah Terdata": "Registered Houses",
  "Jumlah unit hunian terdata pada wilayah terpilih (tanpa nomor rumah atau alamat pribadi).":
    "Number of registered housing units in the selected area (without house numbers or personal addresses).",
  "Kepala Keluarga": "Households (KK)",
  "Kepala Keluarga (KK)": "Households (KK)",
  "Total KK terdata pada wilayah terpilih.":
    "Total registered households (KK) in the selected area.",
  "Warga Terdata": "Registered Residents",
  "Total penduduk (jiwa) terdata pada wilayah terpilih.":
    "Total registered residents in the selected area.",
  "Hunian": "Units",
  "hunian": "units",
  "Jiwa": "People",
  "jiwa": "people",
  "Data belum tersedia": "Data not yet available",
  "Data tidak tersedia": "Data unavailable",
  "Data belum tersedia untuk demografi dan partisipasi pada periode ini.":
    "Demographic and participation data are not yet available for this period.",
  "Layanan Gempolin": "Gempolin Service",
  "Data operasional layanan (WIB), terpisah dari partisipasi mandiri warga":
    "Operational service data (WIB), separate from independent resident participation",
  "Data belum tersedia untuk layanan Gempolin pada periode ini.":
    "Gempolin service data is not yet available for this period.",
  "Jumlah Request": "Total Requests",
  "Jumlah Request Gempolin": "Gempolin Total Requests",
  "Total permintaan layanan pengolahan sampah Gempolin pada wilayah dan periode (WIB) terpilih.":
    "Total Gempolin waste processing service requests in the selected area and period (WIB).",
  "Berat Terverifikasi": "Verified Weight",
  "Berat Terverifikasi (kg)": "Verified Weight (kg)",
  "Berat sampah terverifikasi timbangan Gempolin. Angka ini berbeda makna dari partisipasi mandiri warga.":
    "Waste weight verified by Gempolin scales. This differs from independent resident participation.",
  "Jumlah Terolah": "Processed Requests",
  "Jumlah Terolah (request)": "Processed Requests",
  "Jumlah permintaan layanan Gempolin yang telah selesai diolah pada tanggal diolah (WIB).":
    "Number of Gempolin service requests completed on the processing date (WIB).",
  "request": "requests",
  "Tren Pengolahan": "Processing Trend",
  "Tren Pengolahan Gempolin": "Gempolin Processing Trend",
  "Grafik berat sampah terverifikasi (kg) per periode; arahkan kursor ke titik grafik untuk melihat jumlah request terolah.":
    "Verified waste weight (kg) chart per period; hover over points to see processed requests.",
  "Memuat grafik tren...": "Loading trend chart...",
  "Komposisi Sampah Masuk": "Incoming Waste Composition",
  "Perbandingan berat sampah masuk kategori organik dan non-organik beserta persentasenya.":
    "Comparison of incoming organic and non-organic waste weight and their percentages.",
  "Memuat grafik komposisi sampah...": "Loading waste composition chart...",
  "Total Masuk": "Total Incoming",
  "Organik": "Organic",
  "Non-organik": "Non-organic",
  "Total sampah masuk tercatat 0 kg pada filter ini.":
    "Total incoming waste is recorded as 0 kg for this filter.",
  "Pengolahan per Metode": "Processing by Method",
  "Distribusi agregat jumlah request pengolahan sampah berdasarkan metode pengolahan pada wilayah dan periode terpilih.":
    "Aggregate waste processing request distribution by processing method for the selected area and period.",
  "Filter periode hanya berlaku pada data Gempolin; data demografi dan partisipasi bersifat snapshot tetap.":
    "Period filter applies only to Gempolin data; demography and participation data are fixed snapshots.",
  "Memuat grafik pengolahan per metode...":
    "Loading processing method chart...",
  "Data metode pengolahan belum tersedia dari sumber":
    "Processing method data is not yet available from source",
  "Data belum tersedia untuk rincian metode pengolahan.":
    "Processing method breakdown is not yet available.",
  "Rekap Gempolin per RT": "Gempolin Recap per RT",
  "Wilayah (RW / RT)": "Area (RW / RT)",
  "Total Terolah": "Total Processed",
  "Berat Verifikasi": "Verified Weight",
  "Berat setelah verifikasi lapangan. Berbeda dengan Berat Terolah yang mencerminkan hasil olah aktual (BR-03).":
    "Weight after field verification. Differs from Processed Weight which reflects actual processed output (BR-03).",
  "Rekap Bulanan Gempolin": "Gempolin Monthly Recap",
  "Kelurahan Gempolsari · Berdasarkan tanggal diolah (WIB)":
    "Gempolsari Sub-district · Based on processing date (WIB)",
  "Berdasarkan tanggal diolah (WIB)": "Based on processing date (WIB)",
  "Periode / Bulan": "Period / Month",
  "Total Permintaan": "Total Requests",
  "Berat Terolah": "Processed Weight",
  "Selisih": "Difference",
  "Selisih (Residu)": "Difference (Residue)",
  "Aktif": "Active",
  "bulan": "months",
  "Detail Harian": "Daily Details",
  "Sebelumnya": "Previous",
  "Berikutnya": "Next",
  "Halaman lainnya": "More pages",
  "Pengomposan": "Composting",
  "Budidaya Maggot (BSF)": "Maggot Cultivation (BSF)",
  "Daur Ulang Terpilah": "Sorted Recycling",
  "Pencacahan / Olah Lanjut": "Shredding / Further Processing",
  "Total Sampah per RT": "Total Waste per RT",
  "Agregat berat sampah terverifikasi (kg) per RT tanpa data pribadi warga.":
    "Aggregate verified waste weight (kg) per RT without residents' personal data.",
  "Memuat grafik per RT...": "Loading per-RT chart...",
  "Total Sampah (kg)": "Total Waste (kg)",
  "Top 10": "Top 10",
  "Tertinggi": "Highest",
  "Terendah": "Lowest",
  "Urut RT": "Sort by RT",

  // Peta Partisipasi
  "Peta Partisipasi Spasial": "Spatial Participation Map",
  "Visualisasi geografis sebaran 5-kelas partisipasi pilah-olah sampah di 67 RT Kelurahan Gempolsari.":
    "Geographic visualization of 5-class waste sorting and processing participation across 67 RTs in Gempolsari Sub-district.",
  "Indikator": "Indicator",
  "Indikator Partisipasi": "Participation Indicator",
  "Wilayah RW": "RW Area",
  "Cari RT": "Search RT",
  "Contoh: RT 003": "Example: RT 003",
  "Cari RT / RW": "Search RT / RW",
  "Cari RT atau RW": "Search RT or RW",
  "Cari RT atau RW...": "Search RT or RW...",
  "Peta": "Map",
  "Tabel": "Table",
  "Tutup": "Close",
  "Standar": "Standard",
  "Jalan": "Street",
  "Satelit": "Satellite",
  "Lihat di peta": "View on map",
  "Peta wilayah belum tersedia. Data ditampilkan dalam bentuk tabel.":
    "Area map is not yet available. Data is shown in table format.",
  "Reset": "Reset",
  "Tampilan Peta": "Map View",
  "Tampilan Tabel": "Table View",
  "KK Memilah": "Households Sorting",
  "KK Mengolah": "Households Processing",
  "Rumah Memilah": "Houses Sorting",
  "Rumah Mengolah": "Houses Processing",
  "Warga Memilah": "Residents Sorting",
  "Warga Mengolah": "Residents Processing",
  "Legenda Partisipasi": "Participation Legend",
  "Legenda Klasifikasi": "Classification Legend",
  "(Klik untuk filter)": "(Click to filter)",
  "(Klik untuk rapor lengkap)": "(Click for full report)",
  "Sangat Tinggi": "Very High",
  "Tinggi": "High",
  "Sedang": "Moderate",
  "Rendah": "Low",
  "Sangat Rendah": "Very Low",
  "Sangat Tinggi (80%–100%)": "Very High (80%–100%)",
  "Tinggi (60%–<80%)": "High (60%–<80%)",
  "Sedang (40%–<60%)": "Moderate (40%–<60%)",
  "Rendah (20%–<40%)": "Low (20%–<40%)",
  "Sangat Rendah (0%–<20%)": "Very Low (0%–<20%)",
  "Data Tidak Tersedia": "Data Unavailable",
  "Wilayah Administrasi": "Administrative Area",
  "Realisasi Partisipasi": "Participation Achieved",
  "Total Terdata": "Total Registered",
  "Persentase (%)": "Percentage (%)",
  "Klasifikasi": "Classification",
  "Aksi": "Action",
  "Detail": "Detail",
  "Tidak ada data RT yang cocok dengan kriteria pencarian atau filter.":
    "No RT data matches the search or filter criteria.",
  "Menampilkan": "Showing",
  "dari": "of",
  "wilayah RT": "RT areas",
  "Rapor Partisipasi RT": "RT Participation Report",
  "Demografi Wilayah": "Area Demographics",
  "KK (Keluarga)": "KK (Households)",
  "Jiwa (Warga)": "People (Residents)",
  "Capaian 6 Indikator Partisipasi": "6 Participation Indicators Achievement",
  "Pilah & Olah Sampah": "Waste Sorting & Processing",
  "Belum ada data warga terdaftar": "No registered resident data yet",
  "Privasi Warga Terlindungi": "Resident Privacy Protected",
  "Seluruh data profil di atas disajikan murni secara agregat pada tingkat rukun tetangga (RT). Sistem tidak menampilkan nama warga, nomor rumah, maupun alamat pribadi.":
    "All profile data above is presented purely in aggregate at the neighborhood unit (RT) level. The system does not display resident names, house numbers, or personal addresses.",
  "*Data diperbarui secara periodik • Waktu Indonesia Barat (WIB)":
    "*Data is updated periodically • Western Indonesian Time (WIB)",
  "Tutup Rapor RT": "Close RT Report",

  // Aktivitas Publik
  "Aktivitas Publik": "Public Activities",
  "Informasi kegiatan, edukasi pemilahan sampah, dan pengumuman Kelurahan Gempolsari.":
    "Activity updates, waste sorting education, and announcements for Gempolsari Sub-district.",
  "Cari judul atau lokasi...": "Search title or location...",
  "Semua": "All",
  "Edukasi": "Education",
  "Kegiatan Warga": "Community Activity",
  "Pengumuman": "Announcement",
  "Inovasi": "Innovation",
  "Belum ada aktivitas yang dipublikasikan.":
    "No activities have been published yet.",
  "Tidak ada aktivitas yang sesuai dengan pencarian.":
    "No activities match your search.",
  "Tampilkan semua aktivitas": "Show all activities",
  "Kembali ke Daftar Aktivitas": "Back to Activity List",
  "Bagikan": "Share",
  "Tautan aktivitas": "Activity link",
  "Salin Tautan": "Copy Link",
  "Tautan disalin": "Link copied",
  "Aktivitas tidak ditemukan": "Activity not found",
  "Aktivitas yang Anda buka mungkin telah dihapus atau tautan tidak valid.":
    "The activity you opened may have been deleted or the link is invalid.",
};

const UNIT_MAP: Record<string, string> = {
  Rumah: "Houses",
  KK: "Households",
  Jiwa: "People",
  hunian: "units",
  jiwa: "people",
};

const OBJECT_LOWER_MAP: Record<string, string> = {
  rumah: "houses",
  "kepala keluarga": "households",
  warga: "residents",
};

const ACTIVITY_LOWER_MAP: Record<string, string> = {
  memilah: "sorting",
  mengolah: "processing",
};

export const PUBLIC_PATTERN_REPLACEMENTS: Array<[RegExp, string]> = [
  [/^Semua \((\d+)\)$/, "All ($1)"],
  [/^Seluruh periode \((.+)\)$/, "All periods ($1)"],
  [/^Minggu (\d+)/, "Week $1"],
  [/^Kelas (.+)$/, "Class $1"],
  [/^Partisipasi pemilahan dan pengolahan sampah di Kelurahan Gempolsari\.\s*(\d+) dari (\d+) RT ditampilkan\.$/, "Waste sorting and processing participation in Gempolsari Sub-district. Showing $1 of $2 RTs."],
  [/^Hal\. (\d+) dari (\d+)$/, "Page $1 of $2"],
  [/^Lihat detail (.+)$/, "View details for $1"],
  [/^Penjelasan (.+)$/, "Explanation of $1"],
  [/^Bantuan istilah (.+)$/, "Help for $1"],
  [/^Capaian (.+) Memilah$/, "Achievement: $1 Sorting"],
  [/^Capaian (.+) Mengolah$/, "Achievement: $1 Processing"],
  [/^Kepala Keluarga Memilah$/, "Households Sorting"],
  [/^Kepala Keluarga Mengolah$/, "Households Processing"],
  [/^([\d.,]+) kg \(([\d.,]+) request\)$/, "$1 kg ($2 requests)"],
  [
    /^([\d.,]+) permintaan tercatat menurut metode$/,
    "$1 requests recorded by method",
  ],
  [/^(.+) · Berdasarkan tanggal diolah \(WIB\)$/, "$1 · Based on processing date (WIB)"],
  [
    /^([\d.,]+) kg terverifikasi · ([\d.,]+) request terolah$/,
    "$1 kg verified · $2 processed requests",
  ],
  [/^([\d.,]+) kg terverifikasi$/, "$1 kg verified"],
  [/^([\d.,]+) dari ([\d.,]+)$/, "$1 of $2"],
  [
    /© (\d{4}) Kelurahan Gempolsari\. Gempolin — Sistem Informasi\s+Pengelolaan Sampah\./,
    "© $1 Gempolsari Sub-district. Gempolin — Waste Management Information System.",
  ],
];

const DATE_MONTH_PATTERNS: Array<[RegExp, string]> = [
  [/\bJanuari\b/g, "January"],
  [/\bFebruari\b/g, "February"],
  [/\bMaret\b/g, "March"],
  [/\bMei\b/g, "May"],
  [/\bJuni\b/g, "June"],
  [/\bJuli\b/g, "July"],
  [/\bAgustus\b/g, "August"],
  [/\bOktober\b/g, "October"],
  [/\bDesember\b/g, "December"],
  [/\bAgt\b/g, "Aug"],
  [/\bAgu\b/g, "Aug"],
  [/\bOkt\b/g, "Oct"],
  [/\bDes\b/g, "Dec"],
];

export function translateWithRules(
  raw: string,
  exactPhrases: Record<string, string>,
  patterns: Array<[RegExp, string]>,
): string {
  const trimmed = raw.trim();
  const normalized = trimmed.replace(/\s+/g, " ");
  if (!normalized) return raw;

  const exact = exactPhrases[normalized];
  if (exact) {
    return raw.replace(trimmed, exact);
  }

  // Pola dinamis khusus indikator partisipasi & satuan
  const focusDescMatch = normalized.match(
    /^Persentase (rumah|kepala keluarga|warga) yang aktif (memilah|mengolah) sampah secara mandiri\.$/,
  );
  if (focusDescMatch) {
    const obj = OBJECT_LOWER_MAP[focusDescMatch[1]] ?? focusDescMatch[1];
    const act = ACTIVITY_LOWER_MAP[focusDescMatch[2]] ?? focusDescMatch[2];
    return raw.replace(
      trimmed,
      `Percentage of ${obj} actively ${act} waste independently.`,
    );
  }

  const drawerDenomMatch = normalized.match(
    /^dari ([\d.,]+) (Rumah|KK|Jiwa)$/,
  );
  if (drawerDenomMatch) {
    const unit = UNIT_MAP[drawerDenomMatch[2]] ?? drawerDenomMatch[2];
    return raw.replace(trimmed, `of ${drawerDenomMatch[1]} ${unit}`);
  }

  const rowUnitMatch = normalized.match(/^([\d.,]+) (hunian|KK|jiwa)$/);
  if (rowUnitMatch) {
    const unit = UNIT_MAP[rowUnitMatch[2]] ?? rowUnitMatch[2];
    return raw.replace(trimmed, `${rowUnitMatch[1]} ${unit}`);
  }

  let updated = normalized;
  for (const [pattern, replacement] of patterns) {
    updated = updated.replace(pattern, replacement);
  }

  // Hanya terjemahkan nama bulan pada label tanggal/periode singkat agar kalimat artikel utuh tetap dikirim ke /api/translate
  if (normalized.split(/\s+/).length <= 8 || updated !== normalized) {
    for (const [pattern, replacement] of DATE_MONTH_PATTERNS) {
      updated = updated.replace(pattern, replacement);
    }
  }

  if (updated !== normalized) {
    return raw.replace(trimmed, updated);
  }

  return raw;
}

export function translatePublicText(raw: string): string {
  return translateWithRules(raw, EXACT_PHRASES, PUBLIC_PATTERN_REPLACEMENTS);
}

export function parseGoogleTranslatePayload(
  payload: unknown,
  fallback: string,
): string {
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) {
    return fallback;
  }
  const chunks: string[] = [];
  for (const segment of payload[0]) {
    if (Array.isArray(segment) && typeof segment[0] === "string") {
      chunks.push(segment[0]);
    }
  }
  const joined = chunks.join("").trim();
  if (!joined) return fallback;
  return joined
    .replace(/\bgempolin\b/gi, "Gempolin")
    .replace(/\bgempolsari\b/gi, "Gempolsari")
    .replace(/\bwib\b/gi, "WIB");
}
