import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { fetchAdminArticles } from "@/lib/article-api";
import { adminArticleFilters, type ArticleSearchParams } from "@/lib/article-filters";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import type { Metadata } from "next";
import AdminArticleShell from "./components/admin-article-shell";

export const metadata: Metadata = {
  title: "Manajemen Aktivitas | Gempolin Kelurahan Gempolsari",
  description:
    "Pengelolaan publikasi aktivitas, edukasi, dan pengumuman Kelurahan Gempolsari.",
};

interface Props {
  searchParams: Promise<ArticleSearchParams>;
}

export default async function AdminAktivitasPage({ searchParams }: Props) {
  const [token, params] = await Promise.all([requireToken(), searchParams]);
  const result = await withAuthRedirect(
    fetchAdminArticles(adminArticleFilters(params), token),
  );

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Manajemen Aktivitas" />
      <AdminArticleShell {...result} />
    </div>
  );
}
