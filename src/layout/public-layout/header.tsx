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
import { useTheme } from "@/context/theme-context";
import { Link, usePathname } from "@/i18n/navigation";
import {
  InfoCircleIcon,
  LayoutGridIcon,
  MapIcon,
  MoonIcon,
  PageIcon,
  SunIcon,
} from "@/icons";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import Image from "next/image";
import PublicTranslateToggle from "./public-translate-toggle";

const helpItems = ["participation", "aggregation", "unavailable", "gempolin"] as const;

export default function PublicHeader() {
  const pathname = usePathname();
  const t = useTranslations("public");
  const { theme, toggleTheme } = useTheme();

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
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-1 px-3 xsm:gap-x-2 xsm:px-4 sm:gap-x-4 sm:px-6 lg:h-16 lg:flex-nowrap lg:px-8">
        <Link
          href="/"
          aria-label={t("nav.home")}
          className="flex h-16 min-w-0 flex-1 touch-manipulation items-center gap-1 rounded-lg focus-visible:outline-2 focus-visible:outline-brand-600 xsm:gap-2 sm:gap-3 lg:flex-none dark:focus-visible:outline-brand-400"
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
          <div className="flex min-w-0 flex-col border-s border-gray-200 ps-1.5 xsm:ps-2 sm:ps-3 dark:border-gray-700">
            <span
              translate="no"
              className="truncate text-sm font-bold leading-tight text-gray-900 sm:text-base dark:text-white"
            >
              Gempolin
            </span>
            <span className="hidden truncate text-xs font-medium leading-tight text-gray-500 xsm:inline dark:text-gray-400">
              {t("brandSubtitle")}
            </span>
          </div>
        </Link>

        <nav
          aria-label={t("nav.label")}
          className="order-last grid w-full grid-cols-3 gap-1 border-t border-gray-100 py-2 sm:gap-2 lg:order-none lg:flex lg:w-auto lg:border-0 lg:py-0 dark:border-gray-800"
        >
          {navLinks.map(({ href, label, icon: Icon, isActive }) => (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-11 touch-manipulation flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-center text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm dark:focus-visible:outline-brand-400",
                isActive
                  ? "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-400"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white",
              )}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span className="text-balance">{label}</span>
            </Link>
          ))}
        </nav>

        <div className="flex h-16 shrink-0 items-center sm:gap-1">
          <div
            role="group"
            aria-label={t("controls.language")}
            className="*:h-11 *:gap-0 *:border-0 *:p-0 [&_button]:size-11 [&_button]:touch-manipulation [&_button]:p-0 [&_svg]:hidden"
          >
            <PublicTranslateToggle />
          </div>

          <Dialog>
            <DialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={t("help.button")}
                  className="touch-manipulation xl:w-auto xl:gap-2 xl:px-3"
                >
                  <InfoCircleIcon aria-hidden="true" className="size-5" />
                  <span className="hidden xl:inline">{t("help.button")}</span>
                </Button>
              }
            />
            <DialogContent className="max-h-9/10 overflow-y-auto overscroll-contain sm:max-w-xl">
              <DialogHeader className="pe-8">
                <DialogTitle className="text-balance">
                  {t("help.title")}
                </DialogTitle>
                <DialogDescription className="text-pretty">
                  {t("help.description")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3.5 pt-2">
                {helpItems.map((item) => (
                  <div
                    key={item}
                    className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-900/60"
                  >
                    <h3 className="text-balance font-semibold text-gray-900 dark:text-white">
                      {t(`help.items.${item}Title`)}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-pretty text-gray-600 dark:text-gray-400">
                      {t(`help.items.${item}Desc`)}
                    </p>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t(theme === "dark" ? "controls.lightTheme" : "controls.darkTheme")}
            className="touch-manipulation"
            onClick={toggleTheme}
          >
            {theme === "dark" ? (
              <SunIcon aria-hidden="true" />
            ) : (
              <MoonIcon aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
