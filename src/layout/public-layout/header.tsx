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
      {/* < lg: baris 1 = branding + bahasa/tema, baris 2 = navigasi + Tentang/Bantuan.
          >= lg: satu baris; pembungkus baris 2 memakai lg:contents. */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 px-4 sm:gap-x-4 sm:px-6 lg:h-16 lg:flex-nowrap lg:justify-between lg:px-8">
        {/* Sisi Kiri: Branding Kelurahan & Logo Itenas Resik */}
        <Link
          href="/"
          className="group order-1 flex h-16 min-w-0 flex-1 items-center gap-2 sm:gap-3 lg:order-none lg:flex-none lg:shrink-0"
        >
          <div className="relative h-6 w-16 shrink-0 sm:h-7 sm:w-20">
            <Image
              src="/images/logo/itenas-resik-light.png"
              alt="Logo Itenas Resik"
              width={160}
              height={56}
              className="h-6 w-16 object-contain sm:h-7 sm:w-20 dark:hidden"
              loading="eager"
            />
            <Image
              src="/images/logo/itenas-resik-dark.png"
              alt="Logo Itenas Resik"
              width={160}
              height={56}
              className="hidden h-6 w-16 object-contain sm:h-7 sm:w-20 dark:block"
              loading="eager"
            />
          </div>
          <div className="flex min-w-0 flex-col border-s border-gray-200 ps-2 sm:ps-3 dark:border-gray-700">
            <span className="truncate text-sm font-bold leading-tight text-gray-900 sm:text-base dark:text-white">
              Gempolin
            </span>
            <span className="truncate text-xs font-medium leading-tight text-gray-500 dark:text-gray-400">
              {t("brandSubtitle")}
            </span>
          </div>
        </Link>

        <div className="order-3 flex w-full items-center justify-between gap-2 border-t border-gray-100 py-2 dark:border-gray-800 lg:contents">
          {/* Sisi Tengah: Navigasi Horizontal */}
          <nav className="flex min-w-0 items-center gap-1 sm:gap-2">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    item.isActive
                      ? "bg-brand-50 font-semibold text-brand-600 dark:bg-brand-950/60 dark:text-brand-400"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Tentang & Bantuan Istilah/Rumus */}
          <div className="flex shrink-0 items-center gap-2">
            <Dialog>
              <DialogTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={t("about.button")}
                    className="gap-2 text-gray-700 dark:text-gray-300"
                  >
                    <UsersIcon className="size-4 text-brand-600 dark:text-brand-400" />
                    <span className="hidden xl:inline">{t("about.button")}</span>
                  </Button>
                }
              />
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>{t("about.title")}</DialogTitle>
                  <DialogDescription>
                    {t("about.description")}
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
                      {t("about.teamTitle")}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                      {t.rich("about.teamDesc", {
                        strong: (chunks) => (
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            {chunks}
                          </span>
                        ),
                      })}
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
                    aria-label={t("help.button")}
                    className="gap-2 text-gray-700 dark:text-gray-300"
                  >
                    <InfoCircleIcon className="size-4 text-brand-600 dark:text-brand-400" />
                    <span className="hidden xl:inline">{t("help.button")}</span>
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
          </div>
        </div>

        {/* Sisi Kanan: Bahasa & Theme Toggler (STRICT: Tanpa Link Login Admin) */}
        <div className="order-2 flex h-16 shrink-0 items-center gap-2 lg:order-none">
          <PublicTranslateToggle />

          <ThemeToggleButton />
        </div>
      </div>
    </header>
  );
}
