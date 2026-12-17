import ItenasResikBadge from "@/components/common/itenas-resik-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UsersIcon } from "@/icons";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import PublicHeader from "./header";

interface Props {
  children: React.ReactNode;
}

export default async function PublicLayout({ children }: Props) {
  const t = await getTranslations("public");

  return (
    <div className="flex min-h-dvh flex-col bg-gray-50 dark:bg-gray-950">
      <a
        href="#public-main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-60 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-gray-900 dark:focus:bg-gray-800 dark:focus:text-white"
      >
        {t("nav.skipToContent")}
      </a>
      <PublicHeader />
      <main
        id="public-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl grow scroll-mt-32 p-4 sm:p-6 lg:scroll-mt-16 lg:p-8"
      >
        {children}
      </main>
      <footer className="border-t border-gray-200 bg-white py-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-gray-500 sm:flex-row sm:px-6 sm:text-start lg:px-8 dark:text-gray-400">
          <p className="text-pretty">
            {t("footer", { year: new Date().getFullYear() })}
          </p>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-3">
            <ItenasResikBadge label={t("supportedBy")} />
            <Dialog>
              <DialogTrigger
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={t("about.title")}
                    className="min-h-11 touch-manipulation"
                  >
                    <UsersIcon aria-hidden="true" className="size-4" />
                    {t("about.button")}
                  </Button>
                }
              />
              <DialogContent className="max-h-9/10 overflow-y-auto overscroll-contain">
                <DialogHeader className="pe-8">
                  <DialogTitle className="text-balance">
                    {t("about.title")}
                  </DialogTitle>
                  <DialogDescription className="text-pretty">
                    {t("about.description")}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-2">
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
                    <h3 className="text-balance font-semibold text-gray-900 dark:text-white">
                      {t("about.teamTitle")}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-pretty text-gray-600 dark:text-gray-400">
                      {t.rich("about.teamDesc", {
                        strong: (chunks) => (
                          <strong className="font-semibold text-gray-800 dark:text-gray-200">
                            {chunks}
                          </strong>
                        ),
                      })}
                    </p>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </footer>
    </div>
  );
}
