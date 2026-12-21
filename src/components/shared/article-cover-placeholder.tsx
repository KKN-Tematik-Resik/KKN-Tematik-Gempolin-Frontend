import { FileImgIcon } from "@/icons";
import { useTranslations } from "next-intl";

interface Props {
  compact?: boolean;
}

export default function ArticleCoverPlaceholder({ compact = false }: Props) {
  const t = useTranslations("public.articles");
  return (
    <div
      role="img"
      aria-label={t("noCover")}
      className="flex size-full flex-col items-center justify-center gap-2 bg-brand-50 text-brand-800 dark:bg-brand-950/40 dark:text-brand-300"
    >
      <FileImgIcon aria-hidden="true" className={compact ? "size-5" : "size-10"} />
      {compact ? null : <span className="text-sm font-medium">{t("noCover")}</span>}
    </div>
  );
}
