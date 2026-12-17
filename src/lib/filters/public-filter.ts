import { z } from "zod";
import type { PublicFilterState } from "@/types/public-dashboard";

export type SearchParams = Record<string, string | string[] | undefined>;

export const DEFAULT_PUBLIC_FILTER: PublicFilterState = {
  periodMode: "semua",
  selectedDate: "",
  selectedWeek: "",
  selectedMonth: "",
  startDate: "",
  endDate: "",
  rw: "all",
  rt: "all",
  objek: "rumah",
  aktivitas: "memilah",
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const date = z.string().regex(DATE_RE).catch("");

// Tiap field punya skema & fallback sendiri: satu nilai rusak di URL tidak menggugurkan yang lain.
const urlSchema = z.object({
  mode: z.enum(["semua", "harian", "mingguan", "bulanan", "kustom"]).catch("semua"),
  tanggal: date,
  minggu: z.string().regex(/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/).catch(""),
  periode: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).catch(""),
  dari: date,
  sampai: date,
  rw: z.string().regex(/^\d{2}$/).catch("all"),
  rt: z.string().regex(/^\d{2}$/).catch("all"),
  objek: z.enum(["rumah", "kk", "warga"]).catch("rumah"),
  aktivitas: z.enum(["memilah", "mengolah"]).catch("memilah"),
});

const EMPTY_RANGE = "Tanggal awal dan tanggal akhir harus diisi";
const REVERSED_RANGE = "Tanggal akhir tidak boleh lebih awal daripada tanggal awal";

export const publicDateRangeSchema = z
  .object({
    startDate: z.string().min(1, EMPTY_RANGE),
    endDate: z.string().min(1, EMPTY_RANGE),
  })
  .refine((v) => v.endDate >= v.startDate, { message: REVERSED_RANGE, path: ["endDate"] });

export function validatePublicDateRange(
  startDate: string,
  endDate: string,
): { valid: boolean; error: string | null } {
  const result = publicDateRangeSchema.safeParse({ startDate, endDate });
  return result.success
    ? { valid: true, error: null }
    : { valid: false, error: result.error.issues[0].message };
}

export function parsePublicFilter(sp: SearchParams): PublicFilterState {
  const first = (key: string) => {
    const value = sp[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const u = urlSchema.parse(Object.fromEntries(Object.keys(urlSchema.shape).map((k) => [k, first(k)])));

  const hasPeriod =
    (u.mode === "harian" && u.tanggal) ||
    (u.mode === "mingguan" && u.minggu) ||
    (u.mode === "bulanan" && u.periode) ||
    (u.mode === "kustom" && validatePublicDateRange(u.dari, u.sampai).valid);

  return {
    periodMode: hasPeriod ? u.mode : "semua",
    selectedDate: u.tanggal,
    selectedWeek: u.minggu,
    selectedMonth: u.periode,
    startDate: u.dari,
    endDate: u.sampai,
    rw: u.rw,
    rt: u.rw === "all" ? "all" : u.rt,
    objek: u.objek,
    aktivitas: u.aktivitas,
  };
}

/** Kebalikan parsePublicFilter: hanya nilai non-default yang ditulis ke URL. */
export function toFilterQuery(f: PublicFilterState): Record<string, string> {
  const q: Record<string, string> = {};
  if (f.periodMode !== "semua") q.mode = f.periodMode;
  if (f.periodMode === "harian") q.tanggal = f.selectedDate;
  if (f.periodMode === "mingguan") q.minggu = f.selectedWeek;
  if (f.periodMode === "bulanan") q.periode = f.selectedMonth;
  if (f.periodMode === "kustom") {
    q.dari = f.startDate;
    q.sampai = f.endDate;
  }
  if (f.rw !== "all") q.rw = f.rw;
  if (f.rw !== "all" && f.rt !== "all") q.rt = f.rt;
  if (f.objek !== "rumah") q.objek = f.objek;
  if (f.aktivitas !== "memilah") q.aktivitas = f.aktivitas;
  return q;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

function monthRange(ym: string): { from: string; to: string } {
  const [y, m] = ym.split("-").map(Number);
  return { from: `${ym}-01`, to: iso(new Date(Date.UTC(y, m, 0))) };
}

export function isoWeekRange(week: string): { from: string; to: string } {
  const [y, w] = week.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(y, 0, 4)); // 4 Jan selalu di minggu ISO ke-1
  const monday = addDays(jan4, -((jan4.getUTCDay() + 6) % 7) + (w - 1) * 7);
  return { from: iso(monday), to: iso(addDays(monday, 6)) };
}

export function toApiPeriod(f: PublicFilterState): {
  from?: string;
  to?: string;
  grain: "daily" | "monthly";
} {
  switch (f.periodMode) {
    case "harian":
      return { from: f.selectedDate, to: f.selectedDate, grain: "daily" };
    case "mingguan":
      return { ...isoWeekRange(f.selectedWeek), grain: "daily" };
    case "bulanan":
      return { ...monthRange(f.selectedMonth), grain: "monthly" };
    case "kustom":
      return { from: f.startDate, to: f.endDate, grain: "daily" };
    default:
      return { grain: "monthly" };
  }
}

/** Jendela tren 6 bulan yang berakhir di bulan periode terpilih; mode "semua" = seluruh riwayat. */
export function trendWindow(f: PublicFilterState): { from?: string; to?: string } {
  const end = toApiPeriod(f).to;
  if (!end) return {};
  const [y, m] = end.slice(0, 7).split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 6, 1));
  return { from: iso(start), to: monthRange(end.slice(0, 7)).to };
}

/** Kunci minggu ISO ("2026-W45") untuk tanggal "YYYY-MM-DD". */
export function isoWeekOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  const thursday = addDays(d, 3 - ((d.getUTCDay() + 6) % 7)); // minggu ISO ikut tahun hari Kamisnya
  const year = thursday.getUTCFullYear();
  const week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / (7 * 86_400_000)) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
}
