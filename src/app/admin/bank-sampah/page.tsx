import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { bankSampahMockDataset } from "@/data/mock/bank-sampah-data";
import type { Metadata } from "next";
import { Suspense } from "react";
import BankSampahClient from "./components/bank-sampah-client";

export const metadata: Metadata = {
  title: "Informasi Bank Sampah | Gempolin Kelurahan Gempolsari",
  description:
    "Rekapitulasi agregat penimbangan sampah terpilah Bank Sampah Kelurahan Gempolsari",
};

export default function BankSampahPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Informasi Bank Sampah" />
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-20 w-full animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
              <div className="h-36 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
              <div className="h-36 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
              <div className="h-36 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
            </div>
            <div className="h-80 w-full animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
          </div>
        }
      >
        <BankSampahClient dataset={bankSampahMockDataset} />
      </Suspense>
    </div>
  );
}
