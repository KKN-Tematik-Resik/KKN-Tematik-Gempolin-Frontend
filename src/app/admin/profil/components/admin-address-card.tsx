import { Card } from "@/components/ui/card";
import type { AddressInfo } from "@/types/profil";

export interface AdminAddressCardProps {
  initialData: AddressInfo;
}

export default function AdminAddressCard({
  initialData,
}: AdminAddressCardProps) {
  return (
    <Card className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
      <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
        Alamat Kantor Kelurahan
      </h3>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Alamat Jalan / Lokasi
          </p>
          <p className="text-sm font-medium text-gray-800 sm:text-base dark:text-white/90">
            {initialData.streetAddress}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Kota &amp; Provinsi
          </p>
          <p className="text-sm font-medium text-gray-800 sm:text-base dark:text-white/90">
            {initialData.cityState}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Kode Pos
          </p>
          <p className="text-sm font-medium tabular-nums text-gray-800 sm:text-base dark:text-white/90">
            {initialData.postalCode}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Negara
          </p>
          <p className="text-sm font-medium text-gray-800 sm:text-base dark:text-white/90">
            {initialData.country}
          </p>
        </div>
      </div>
    </Card>
  );
}
