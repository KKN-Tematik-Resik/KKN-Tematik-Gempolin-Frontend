"use client";

import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { Link, useRouter } from "@/i18n/navigation";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  GroupIcon,
  LockIcon,
  XIcon,
} from "@/icons";
import type { SuperadminDashboard } from "@/lib/superadmin/api";
import type { AdminModalMode, AdminUser } from "@/types/super-admin";
import { formatNumber, formatWibTimestamp } from "@/utils";
import { useState } from "react";
import AdminFormModal from "./admin-form-modal";
import AdminTable from "./admin-table";
import type { AdminSortKey } from "./admin-table-utils";
import DeleteConfirmModal from "./delete-confirm-modal";

interface SuperAdminShellProps {
  admins: AdminUser[];
  totalAdmins?: number;
  sort: AdminSortKey;
  children: React.ReactNode;
  summary: Omit<SuperadminDashboard["admin_summary"], "latest_admins">;
  sessionSummary: SuperadminDashboard["session_summary"];
}

export default function SuperAdminShell({
  admins,
  totalAdmins,
  sort,
  children,
  summary,
  sessionSummary,
}: SuperAdminShellProps) {
  const router = useRouter();
  const [modalMode, setModalMode] = useState<AdminModalMode>("closed");
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null);
  const [deleteAdminTarget, setDeleteAdminTarget] = useState<AdminUser | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleAddNew = () => {
    setSelectedAdmin(null);
    setModalMode("create");
  };

  const handleEdit = (admin: AdminUser) => {
    setSelectedAdmin(admin);
    setModalMode("edit");
  };

  const handleDeleteRequest = (admin: AdminUser) => {
    setDeleteAdminTarget(admin);
  };

  // Data diambil ulang dari server setelah mutasi; pesan sukses milik frontend.
  const handleSaved = (message: string) => {
    setModalMode("closed");
    setDeleteAdminTarget(null);
    showToast(message);
    router.refresh();
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4000);
  };

  const lastActivityLabel = formatWibTimestamp(sessionSummary.last_activity_at);

  return (
    <div className="space-y-6">
      {/* Header Sambutan & Breadcrumb */}
      <div className="space-y-2">
        <PageBreadcrumb pageTitle="Kelola Admin" />
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl dark:text-white">
              Halo, Super Admin
            </h1>
          </div>
          <Link
            href="/super-admin/profil"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300"
          >
            <LockIcon className="size-3.5" />
            <span>Kelola Sandi &amp; Sesi Saya</span>
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Toast Notifikasi Feedback */}
      {toastMessage ? (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-xs dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-200"
            aria-label="Tutup notifikasi"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      ) : null}

      {/* Ringkasan Akun & Sesi (4 KPI Cards dari GET /v1/superadmin/dashboard) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Total Akun Admin
            </span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              <GroupIcon className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
            {formatNumber(summary.total_admins)}
          </p>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Kelurahan Gempolsari
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Admin Aktif
            </span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <CheckCircleIcon className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatNumber(summary.active_admins)}
          </p>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Memiliki hak akses aktif
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Admin Nonaktif
            </span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <XIcon className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-gray-600 dark:text-gray-400">
            {formatNumber(summary.inactive_admins)}
          </p>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Akses sementara dinonaktifkan
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Sesi Aktif Anda
            </span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
              <LockIcon className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
            {formatNumber(sessionSummary.active_sessions_count)}
            <span className="ms-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              perangkat
            </span>
          </p>
          <p className="mt-0.5 truncate text-xs text-gray-500 tabular-nums dark:text-gray-400">
            {sessionSummary.current_device
              ? `${sessionSummary.current_device} · ${lastActivityLabel}`
              : `Aktivitas terakhir: ${lastActivityLabel}`}
          </p>
        </div>
      </div>

      {children}

      {/* Tabel Data Admin */}
      <AdminTable
        admins={admins}
        totalAdmins={totalAdmins}
        sort={sort}
        onAddNew={handleAddNew}
        onEdit={handleEdit}
        onDelete={handleDeleteRequest}
      />

      {/* Modal Tambah/Edit */}
      {modalMode !== "closed" ? (
        <AdminFormModal
          key={selectedAdmin?.id ?? "new"}
          mode={modalMode}
          adminData={selectedAdmin}
          onClose={() => setModalMode("closed")}
          onSaved={handleSaved}
        />
      ) : null}

      {/* Modal Konfirmasi Hapus */}
      {deleteAdminTarget ? (
        <DeleteConfirmModal
          adminData={deleteAdminTarget}
          onClose={() => setDeleteAdminTarget(null)}
          onDeleted={handleSaved}
        />
      ) : null}
    </div>
  );
}
