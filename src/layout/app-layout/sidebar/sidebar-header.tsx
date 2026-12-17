"use client";

import { SidebarHeader } from "@/components/ui/sidebar";
import { Link } from "@/i18n/navigation";
import { cn } from "@/utils";
import Image from "next/image";

interface AppSidebarHeaderProps {
  showContent: boolean;
}

export default function AppSidebarHeader({
  showContent,
}: AppSidebarHeaderProps) {
  const boxSizeClass = showContent ? "h-7 w-20" : "h-4 w-11";
  const imgSizeClass = showContent ? "h-7 w-20" : "h-4 w-11";

  return (
    <SidebarHeader className="px-5 py-6">
      <Link
        href="/admin"
        className={cn(
          "group flex items-center gap-3",
          !showContent ? "justify-center" : "justify-start",
        )}
      >
        <div className={cn("relative shrink-0", boxSizeClass)}>
          <Image
            src="/images/logo/itenas-resik-light.png"
            alt="Logo Itenas Resik"
            width={160}
            height={56}
            className={cn(imgSizeClass, "object-contain dark:hidden")}
            priority
          />
          <Image
            src="/images/logo/itenas-resik-dark.png"
            alt="Logo Itenas Resik"
            width={160}
            height={56}
            className={cn(imgSizeClass, "hidden object-contain dark:block")}
            priority
          />
        </div>
        {showContent && (
          <div className="flex flex-col border-s border-gray-200 ps-3 dark:border-gray-700">
            <span className="text-base font-bold leading-tight text-gray-900 dark:text-white">
              Gempolin
            </span>
            <span className="text-xs font-medium leading-tight text-gray-500 dark:text-gray-400">
              Kelurahan Gempolsari
            </span>
          </div>
        )}
      </Link>
    </SidebarHeader>
  );
}
