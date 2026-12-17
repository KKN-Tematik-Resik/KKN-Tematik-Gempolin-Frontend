"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Link, usePathname } from "@/i18n/navigation";
import {
  InfoCircleIcon,
  LayoutGridIcon,
  MapIcon,
  PageIcon,
  UsersIcon,
} from "@/icons";
import ThemeToggleButton from "@/layout/header/theme-toggler";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import Image from "next/image";
import PublicTranslateToggle from "./public-translate-toggle";

export default function PublicHeader() {
  const pathname = usePathname();
  const t = useTranslations("public");

  const navLinks = [
    {
      href: "/",
      label: t("nav.dashboard"),
      icon: LayoutGridIcon,
      isActive: pathname === "/",
    },
    {
      href: "/peta-partisipasi",
      label: t("nav.participationMap"),
      icon: MapIcon,
      isActive:
        pathname === "/peta-partisipasi" ||
        pathname.startsWith("/peta-partisipasi/"),
    },
    {
      href: "/aktivitas",
      label: t("nav.activities"),
      icon: PageIcon,
      isActive:
        pathname === "/aktivitas" || pathname.startsWith("/aktivitas/"),
    },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        {/* Sisi Kiri: Branding Kelurahan & Logo Itenas Resik */}
        <Link href="/" className="group flex items-center gap-3 shrink-0">
          <div className="relative h-7 w-20 shrink-0">
            <Image
              src="/images/logo/itenas-resik-light.png"
              alt="Logo Itenas Resik"
              width={160}
              height={56}
              className="h-7 w-20 object-contain dark:hidden"
              priority
            />
            <Image
              src="/images/logo/itenas-resik-dark.png"
              alt="Logo Itenas Resik"
              width={160}
              height={56}
              className="hidden h-7 w-20 object-contain dark:block"
              priority
            />
          </div>
          <div className="flex flex-col border-s border-gray-200 ps-3 dark:border-gray-700">
            <span className="text-sm font-bold leading-tight text-gray-900 sm:text-base dark:text-white">
              Gempolin
            </span>
            <span className="text-xs font-medium leading-tight text-gray-500 dark:text-gray-400">
              {t("brandSubtitle")}
            </span>
          </div>
        </Link>

        {/* Sisi Tengah: Navigasi Horizontal */}
        <nav className="flex items-center gap-1 sm:gap-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  item.isActive
                    ? "bg-brand-50 font-semibold text-brand-600 dark:bg-brand-950/60 dark:text-brand-400"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="hidden xs:inline sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sisi Kanan: Tentang, Bantuan Istilah/Rumus, Bahasa & Theme Toggler (STRICT: Tanpa Link Login Admin) */}
        <div className="flex items-center gap-2 shrink-0">
          <Dialog>
            <DialogTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 text-gray-700 dark:text-gray-300"
                >
                  <UsersIcon className="size-4 text-brand-600 dark:text-brand-400" />
                  <span className="hidden md:inline">Tentang</span>
                </Button>
              }
            />
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Tentang Aplikasi &amp; Pengembang</DialogTitle>
                <DialogDescription>
                  Informasi sistem pengelolaan sampah Kelurahan Gempolsari dan tim
                  pengembang.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-2 text-sm text-gray-600 dark:text-gray-300">
                <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-900/60">
                  <Image
                    src="/images/logo/itenas-resik-light.png"
                    alt="Itenas Resik"
                    width={240}
                    height={84}
                    className="h-16 w-auto object-contain dark:hidden"
                  />
                  <Image
                    src="/images/logo/itenas-resik-dark.png"
                    alt="Itenas Resik"
                    width={240}
                    height={84}
                    className="hidden h-16 w-auto object-contain dark:block"
                  />
                </div>
                <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-900/60">
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    Tim Pengembang
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                    Dikembangkan oleh{" "}
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      Tim KKN Tematik Itenas Resik
                    </span>{" "}
                    — Program Studi{" "}
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      Sistem Informasi, Institut Teknologi Nasional (Itenas) Bandung
                    </span>
                    , bekerja sama dengan Pemerintah Kelurahan Gempolsari.
                  </p>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 text-gray-700 dark:text-gray-300"
                >
                  <InfoCircleIcon className="size-4 text-brand-600 dark:text-brand-400" />
                  <span className="hidden md:inline">{t("help.button")}</span>
                </Button>
              }
            />
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle>{t("help.title")}</DialogTitle>
                <DialogDescription>
                  {t("help.description")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3.5 pt-2 text-sm text-gray-600 dark:text-gray-300">
                <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-900/60">
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {t("help.items.participationTitle")}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                    {t("help.items.participationDesc")}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-900/60">
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {t("help.items.aggregationTitle")}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                    {t("help.items.aggregationDesc")}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-900/60">
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {t("help.items.unavailableTitle")}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                    {t("help.items.unavailableDesc")}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-900/60">
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {t("help.items.gempolinTitle")}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                    {t("help.items.gempolinDesc")}
                  </p>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <PublicTranslateToggle />

          <ThemeToggleButton />
        </div>
      </div>
    </header>
  );
}
