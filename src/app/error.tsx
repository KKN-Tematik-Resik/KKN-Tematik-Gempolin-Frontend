"use client";

import DataErrorState from "@/components/common/data-error-state";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center p-6">
      <DataErrorState retry={retry} />
    </main>
  );
}
