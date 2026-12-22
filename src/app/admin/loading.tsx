import { Skeleton } from "@/components/ui/skeleton";

// Dipakai bersama semua halaman admin; tinggi menyerupai kartu & tabel asli (cegah CLS).
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat data">
      <Skeleton className="h-28 rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
