import { Button } from "@/components/ui/button";
import { AlertIcon } from "@/icons";

interface DataErrorStateProps {
  retry: () => void;
  title?: string;
}

// Pesan tetap & ramah: detail teknis galat tidak pernah ditampilkan ke pengguna (NFR-22).
export default function DataErrorState({
  retry,
  title = "Data belum dapat dimuat",
}: DataErrorStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
        <AlertIcon className="size-6" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Server data sedang tidak dapat dihubungi atau terjadi kesalahan. Coba lagi beberapa
          saat lagi.
        </p>
      </div>
      <Button onClick={retry}>Coba Lagi</Button>
    </div>
  );
}
