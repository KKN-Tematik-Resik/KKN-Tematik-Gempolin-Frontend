import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { getAdminArticles } from "@/lib/article-service";
import type { Metadata } from "next";
import AdminArticleShell from "./components/admin-article-shell";

export const metadata: Metadata = {
  title: "Manajemen Aktivitas | Gempolin Kelurahan Gempolsari",
  description:
    "Pengelolaan publikasi aktivitas, edukasi, dan pengumuman Kelurahan Gempolsari.",
};

// Server Component (Pre-Task Checklist #1: page.tsx wajib Server Component)
export default function AdminAktivitasPage() {
  const initialArticles = getAdminArticles();

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Manajemen Aktivitas" />
      <AdminArticleShell initialArticles={initialArticles} />
    </div>
  );
}
