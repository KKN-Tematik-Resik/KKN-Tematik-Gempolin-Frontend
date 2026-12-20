"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { AlertIcon } from "@/icons";
import { cn } from "@/utils";

interface LoadErrorNoticeProps {
  message: string;
  className?: string;
}

// Galat API ≠ data kosong: tampil sebagai "gagal dimuat" + coba lagi, bagian lain tetap tampil (NFR-22).
export default function LoadErrorNotice({ message, className }: LoadErrorNoticeProps) {
  const router = useRouter();
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200",
        className,
      )}
    >
      <AlertIcon className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">{message}</span>
      <Button variant="outline" size="xs" onClick={() => router.refresh()}>
        Coba lagi
      </Button>
    </div>
  );
}
