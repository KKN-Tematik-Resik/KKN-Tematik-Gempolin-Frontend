import { PaginationControls } from "@/components/ui/pagination";
import type { ArticlePaginationMeta } from "@/types/article";
import { useTranslations } from "next-intl";

interface Props {
  pagination: ArticlePaginationMeta;
  onPageChange: (page: number) => void;
}

export default function ArticlePagination({ pagination, onPageChange }: Props) {
  const t = useTranslations("public.articles");
  const { currentPage, lastPage, from, to, total } = pagination;
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 pt-4 sm:flex-row dark:border-gray-800">
      <p aria-live="polite" className="text-sm text-gray-600 tabular-nums dark:text-gray-300">
        {t("range", { from: from ?? 0, to: to ?? 0, total })}
      </p>
      {currentPage > lastPage ? (
        <button
          type="button"
          className="min-h-10 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
          onClick={() => onPageChange(lastPage)}
        >
          {t("lastPage")}
        </button>
      ) : (
        <PaginationControls page={currentPage} total={lastPage} onPageChange={onPageChange} />
      )}
    </div>
  );
}
