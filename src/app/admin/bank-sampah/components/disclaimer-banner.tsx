import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { InfoCircleIcon } from "@/icons";
import { cn } from "@/utils";

export interface DisclaimerBannerProps {
  className?: string;
}

export default function DisclaimerBanner({ className }: DisclaimerBannerProps) {
  return (
    <Alert variant="info" className={cn("p-4", className)}>
      <InfoCircleIcon className="size-4.5 shrink-0" />
      <AlertTitle className="text-sm font-semibold">
        Informasi Agregat Baca-Saja (BR-09 &amp; FR-54)
      </AlertTitle>
      <AlertDescription className="text-xs leading-relaxed sm:text-sm">
        Halaman ini hanya menyajikan rekap agregat berat sampah terpilah (kg)
        dari berkas Excel maupun API pasif timbangan Bank Sampah Kelurahan
        Gempolsari. Sistem tidak mengelola saldo nasabah, harga beli, transaksi
        keuangan, data identitas pribadi warga, maupun kontrol perangkat keras
        atau sensor IoT.
      </AlertDescription>
    </Alert>
  );
}
