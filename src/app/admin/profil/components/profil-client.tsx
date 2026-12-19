"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useRouter } from "@/i18n/navigation";
import { AlertIcon, CheckCircleIcon } from "@/icons";
import { countOtherSessions } from "@/lib/profil-service";
import { revokeOtherSessions, revokeSession } from "@/lib/superadmin/actions";
import type { ActionResult } from "@/lib/api/action-result";
import type { ProfilDataset } from "@/types/profil";
import { useState, useTransition } from "react";
import ActiveSessionsCard from "./active-sessions-card";
import AdminAddressCard from "./admin-address-card";
import AdminInfoCard from "./admin-info-card";
import ChangePasswordCard, { type ChangePasswordAction } from "./change-password-card";

export interface ProfilClientProps {
  initialData: ProfilDataset;
  changePasswordAction: ChangePasswordAction;
  /** A5: hanya Superadmin yang punya endpoint untuk mengakhiri sesi tertentu. */
  canManageSessions: boolean;
}

export default function ProfilClient({
  initialData,
  changePasswordAction,
  canManageSessions,
}: ProfilClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Daftar sesi selalu dari server: setelah aksi, cukup minta data terbaru.
  const runSessionAction = (action: () => Promise<ActionResult<unknown>>) => {
    startTransition(async () => {
      const result = await action();
      setNotice({ ok: result.ok, text: result.message });
      if (result.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {notice ? (
        <Alert variant={notice.ok ? "success" : "destructive"} className="p-4" role={notice.ok ? undefined : "alert"}>
          {notice.ok ? <CheckCircleIcon className="size-4.5 shrink-0" /> : <AlertIcon className="size-4.5 shrink-0" />}
          <AlertTitle className="text-sm font-semibold">
            Pembaruan Sesi Perangkat
          </AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="font-medium underline hover:opacity-80"
            >
              Tutup
            </button>
          </AlertDescription>
        </Alert>
      ) : null}

      {/* 1. Informasi Akun & Username Terkunci (BR-12) */}
      <AdminInfoCard initialData={initialData.account} />

      {/* 2. Alamat Kantor Kelurahan (khusus Admin Kelurahan; data menunggu backend) */}
      {initialData.account.role === "admin" ? <AdminAddressCard initialData={initialData.address} /> : null}

      {/* 3. Keamanan & Ganti Kata Sandi Sendiri (FS-09 & TBD-13) */}
      <ChangePasswordCard
        otherSessionsCount={countOtherSessions(initialData.sessions)}
        changePasswordAction={changePasswordAction}
      />

      {/* 4. Sesi Aktif Multi-Perangkat & Timeout 30 Menit (FS-02 & FS-09) */}
      <ActiveSessionsCard
        sessions={initialData.sessions}
        sessionTimeoutMinutes={initialData.sessionTimeoutMinutes}
        isPending={isPending}
        canManageSessions={canManageSessions}
        onRevokeSession={(id) => runSessionAction(() => revokeSession(Number(id)))}
        onRevokeAllOtherSessions={() => runSessionAction(revokeOtherSessions)}
      />
    </div>
  );
}
