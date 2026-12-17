import { cn } from "@/utils";
import Image from "next/image";

export interface ItenasResikBadgeProps {
  label?: string;
  className?: string;
  compact?: boolean;
}

export default function ItenasResikBadge({
  label = "Didukung oleh",
  className,
  compact = false,
}: ItenasResikBadgeProps) {
  const boxClass = compact ? "h-6 w-16" : "h-7 w-20";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2.5",
        compact ? "flex-col gap-1.5" : "flex-wrap justify-center",
        className,
      )}
    >
      <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
        {label}
      </span>
      <div className={cn("relative shrink-0", boxClass)}>
        <Image
          src="/images/logo/itenas-resik-light.png"
          alt="Itenas Resik"
          width={160}
          height={56}
          className={cn(boxClass, "object-contain dark:hidden")}
        />
        <Image
          src="/images/logo/itenas-resik-dark.png"
          alt="Itenas Resik"
          width={160}
          height={56}
          className={cn(boxClass, "hidden object-contain dark:block")}
        />
      </div>
    </div>
  );
}
