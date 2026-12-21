import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { fetchAdminArticles } from "@/lib/article-api";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import type { Metadata } from "next";
import AdminArticleShell from "./components/admin-article-shell";

export const metadata: Metadata = {
  title: "Manajemen Aktivitas | Gempolin Kelurahan Gempolsari",
  description:
    "Pengelolaan publikasi aktivitas, edukasi, dan pengumuman Kelurahan Gempolsari.",
};

// Server Component (Pre-Task Checklist #1: page.tsx wajib Server Component)
export default async function AdminAktivitasPage() {
  const token = await requireToken();
  // shortcut: hanya 100 artikel terbaru karena filter & paginasi tabel masih lokal; pakai query server saat tabel digerakkan URL.
  const { articles, summary, options } = await withAuthRedirect(
    fetchAdminArticles({ sort: "latest", perPage: 100 }, token),
  );

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Manajemen Aktivitas" />
      <AdminArticleShell articles={articles} summary={summary} categories={options.categories} />
    </div>
  );
}
