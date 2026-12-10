"use client";

import MetricCard from "@/components/shared/metric-card";
import { CheckCircleIcon, EyeIcon, PageIcon, ShareIcon } from "@/icons";
import {
  createAdminArticle,
  deleteAdminArticle,
  getAdminArticles,
  updateAdminArticle,
} from "@/lib/article-service";
import type { ArticleFormValues, ArticleRecord } from "@/types/article";
import { useState } from "react";
import ArticleFormModal from "./article-form-modal";
import ArticleTable from "./article-table";
import DeleteArticleModal from "./delete-article-modal";

interface AdminArticleShellProps {
  initialArticles: ArticleRecord[];
}

export default function AdminArticleShell({
  initialArticles,
}: AdminArticleShellProps) {
  const [articles, setArticles] = useState<ArticleRecord[]>(initialArticles);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingArticle, setEditingArticle] = useState<ArticleRecord | null>(
    null,
  );
  const [deletingArticle, setDeletingArticle] = useState<ArticleRecord | null>(
    null,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const totalClicks = articles.reduce((sum, item) => sum + item.clickCount, 0);
  const totalShares = articles.reduce((sum, item) => sum + item.shareCount, 0);

  function handleAddNew() {
    setFormMode("create");
    setEditingArticle(null);
    setFormOpen(true);
  }

  function handleEdit(article: ArticleRecord) {
    setFormMode("edit");
    setEditingArticle(article);
    setFormOpen(true);
  }

  function handleSave(values: ArticleFormValues, id?: string) {
    if (id) {
      updateAdminArticle(id, values);
      setStatusMessage("Aktivitas berhasil diperbarui.");
    } else {
      createAdminArticle(values);
      setStatusMessage("Aktivitas berhasil ditambahkan.");
    }
    setArticles(getAdminArticles());
  }

  function handleConfirmDelete(id: string) {
    const deleted = deleteAdminArticle(id);
    if (deleted) {
      setArticles(getAdminArticles());
      setStatusMessage("Aktivitas berhasil dihapus.");
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Ringkas Admin (FS-10: jumlah klik & dibagikan hanya terlihat admin) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-6">
        <MetricCard
          title="Aktivitas Dipublikasikan"
          value={articles.length}
          unit="aktivitas"
          sublabel="Ditampilkan pada Portal Publik (/aktivitas)"
          icon={
            <PageIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
        />

        <MetricCard
          title="Total Klik Pembaca"
          value={totalClicks}
          unit="klik"
          sublabel="Statistik agregat anonim (khusus Admin Kelurahan)"
          icon={<EyeIcon className="size-5 text-sky-600 dark:text-sky-400" />}
        />

        <MetricCard
          title="Total Dibagikan"
          value={totalShares}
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
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300"
        >
          <span className="flex items-center gap-2">
            <CheckCircleIcon className="size-4 shrink-0" />
            <span>{statusMessage}</span>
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
        onAddNew={handleAddNew}
        onEdit={handleEdit}
        onDelete={(article) => setDeletingArticle(article)}
      />

      {formOpen && (
        <ArticleFormModal
          mode={formMode}
          articleData={editingArticle}
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
        />
      )}

      <DeleteArticleModal
        articleData={deletingArticle}
        onClose={() => setDeletingArticle(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
