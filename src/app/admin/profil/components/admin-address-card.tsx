import { Card } from "@/components/ui/card";
import type { AddressInfo } from "@/types/profil";

export interface AdminAddressCardProps {
  /** Belum dikirim backend → semua isian tampil "—". */
  initialData?: AddressInfo;
}

export default function AdminAddressCard({ initialData }: AdminAddressCardProps) {
  const items = [
    { label: "Alamat Jalan / Lokasi", value: initialData?.streetAddress },
    { label: "Kota & Provinsi", value: initialData?.cityState },
    { label: "Kode Pos", value: initialData?.postalCode },
    { label: "Negara", value: initialData?.country },
  ];

  return (
    <Card className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
      <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
        Alamat Kantor Kelurahan
      </h3>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col gap-1">
            <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">{item.label}</p>
            <p className="text-sm font-medium tabular-nums text-gray-800 sm:text-base dark:text-white/90">
              {item.value || "—"}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
