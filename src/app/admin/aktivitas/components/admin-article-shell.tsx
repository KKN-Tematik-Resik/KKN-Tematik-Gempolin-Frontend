"use client";

import MetricCard from "@/components/shared/metric-card";
import { useRouter } from "@/i18n/navigation";
import { AlertIcon, CheckCircleIcon, EyeIcon, PageIcon, ShareIcon } from "@/icons";
import type { ActionResult } from "@/lib/api/action-result";
import { buildArticleFormData } from "@/lib/article-service";
import type {
  AdminArticleList,
  ArticleFormValues,
  ArticleRecord,
  ArticleRecordDetail,
} from "@/types/article";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { createArticle, deleteArticle, getArticleDetail, updateArticle } from "../actions";
import ArticleFormModal from "./article-form-modal";
import ArticleTable from "./article-table";
import DeleteArticleModal from "./delete-article-modal";

interface StatusMessage {
  ok: boolean;
  text: string;
}

export default function AdminArticleShell({
  articles,
  summary,
  options,
  pagination,
}: AdminArticleList) {
  const router = useRouter();
  const t = useTranslations("adminArticles");
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingArticle, setEditingArticle] = useState<ArticleRecordDetail | null>(
    null,
  );
  const [deletingArticle, setDeletingArticle] = useState<ArticleRecord | null>(
    null,
  );
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);

  function handleAddNew() {
    setFormMode("create");
    setEditingArticle(null);
    setFormOpen(true);
  }

  // Daftar admin tidak memuat isi artikel, jadi detail diambil dulu sebelum form dibuka.
  async function handleEdit(article: ArticleRecord) {
    const result = await getArticleDetail(article.id);
    if (!result.ok) {
      setStatusMessage({ ok: false, text: result.message });
      return;
    }
    setFormMode("edit");
    setEditingArticle(result.data);
    setFormOpen(true);
  }

  async function handleSave(values: ArticleFormValues, id?: number): Promise<ActionResult> {
    const body = buildArticleFormData(values);
    const result = id ? await updateArticle(id, body) : await createArticle(body);
    if (result.ok) {
      setStatusMessage({ ok: true, text: result.message });
      router.refresh();
    }
    return result;
  }

  async function handleConfirmDelete(id: number) {
    const result = await deleteArticle(id);
    setStatusMessage({ ok: result.ok, text: result.message });
    if (result.ok) router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* KPI Ringkas Admin (FS-09: jumlah klik & dibagikan hanya terlihat admin) */}
      <div className="grid grid-cols-1 gap-4 tabular-nums sm:grid-cols-3 md:gap-6">
        <MetricCard
          title={t("total")}
          value={summary.totalArticles}
          unit="aktivitas"
          sublabel={t("breakdown", {
            published: summary.totalPublished,
            draft: summary.totalDraft,
          })}
          icon={
            <PageIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
        />

        <MetricCard
          title="Total Klik Pembaca"
          value={summary.totalClicks}
          unit="klik"
          sublabel="Statistik agregat anonim (khusus Admin Kelurahan)"
          icon={<EyeIcon className="size-5 text-sky-600 dark:text-sky-400" />}
        />

        <MetricCard
          title="Total Dibagikan"
          value={summary.totalShares}
          unit="kali"
          sublabel="Dipicu dari aksi Bagikan / Salin Tautan publik"
          icon={
            <ShareIcon className="size-5 text-emerald-600 dark:text-emerald-400" />
          }
        />
      </div>

      {/* Notifikasi Status Operasi (UC-24, UC-25, UC-26) */}
      {statusMessage && (
        <div
          role={statusMessage.ok ? "status" : "alert"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium",
            statusMessage.ok
              ? "border-green-200 bg-green-50 text-green-800 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300"
              : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300",
          )}
        >
          <span className="flex items-center gap-2">
            {statusMessage.ok ? (
              <CheckCircleIcon className="size-4 shrink-0" />
            ) : (
              <AlertIcon className="size-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold underline-offset-2 hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      <ArticleTable
        articles={articles}
        options={options}
        pagination={pagination}
        onAddNew={handleAddNew}
        onEdit={(article) => void handleEdit(article)}
        onDelete={(article) => setDeletingArticle(article)}
      />

      {formOpen && (
        <ArticleFormModal
          mode={formMode}
          categories={options.categories}
          articleData={editingArticle}
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
        />
      )}

      <DeleteArticleModal
        articleData={deletingArticle}
        onClose={() => setDeletingArticle(null)}
        onConfirm={(id) => void handleConfirmDelete(id)}
      />
    </div>
  );
}
