import ItenasResikBadge from "@/components/common/itenas-resik-badge";
import { getTranslations } from "next-intl/server";
import PublicHeader from "./header";

interface Props {
  children: React.ReactNode;
}

export default async function PublicLayout({ children }: Props) {
  const t = await getTranslations("public");

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <PublicHeader />
      <main className="mx-auto w-full max-w-7xl grow p-4 sm:p-6 lg:p-8">
        {children}
      </main>
      <footer className="border-t border-gray-200 bg-white py-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-gray-500 sm:flex-row sm:px-6 sm:text-start lg:px-8 dark:text-gray-400">
          <p>{t("footer", { year: new Date().getFullYear() })}</p>
          <ItenasResikBadge label={t("supportedBy")} />
        </div>
      </footer>
    </div>
  );
}
