"use client";

import DataErrorState from "@/components/common/data-error-state";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <DataErrorState retry={retry} title="Rekap Pengolahan Gempolin belum dapat dimuat" />
    </div>
  );
}
