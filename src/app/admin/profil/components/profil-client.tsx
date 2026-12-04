"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  applyPasswordChangeSessions,
  countOtherSessions,
  revokeOtherSessions,
  revokeSessionById,
} from "@/data/mock/profil-data";
import { CheckCircleIcon } from "@/icons";
import type { DeviceSession, ProfilDataset } from "@/types/profil";
import { useCallback, useRef, useState } from "react";
import ActiveSessionsCard from "./active-sessions-card";
import AdminAddressCard from "./admin-address-card";
import AdminInfoCard from "./admin-info-card";
import ChangePasswordCard from "./change-password-card";

export interface ProfilClientProps {
  initialData: ProfilDataset;
}

export default function ProfilClient({ initialData }: ProfilClientProps) {
  const [sessions, setSessions] = useState<DeviceSession[]>(
    initialData.sessions,
  );
  const sessionsRef = useRef<DeviceSession[]>(initialData.sessions);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const otherSessionsCount = countOtherSessions(sessions);

  const handleRevokeSession = useCallback((sessionId: string) => {
    const latestSessions = sessionsRef.current;
    const target = latestSessions.find((item) => item.id === sessionId);
    const result = revokeSessionById(latestSessions, sessionId);
    if (!result.revoked) {
      return;
    }
    sessionsRef.current = result.remaining;
    setSessions(result.remaining);
    setSessionNotice(
      `Sesi pada "${target?.deviceName ?? "perangkat lain"}" telah diakhiri.`,
    );
  }, []);

  const handleRevokeAllOtherSessions = useCallback(() => {
    const result = revokeOtherSessions(sessionsRef.current);
    if (result.revokedCount === 0) {
      return;
    }
    sessionsRef.current = result.remaining;
    setSessions(result.remaining);
    setSessionNotice(
      `Sebanyak ${result.revokedCount} sesi di perangkat lain telah diakhiri.`,
    );
  }, []);

  const handlePasswordChanged = useCallback(
    (shouldRevokeOthers: boolean): number => {
      const result = applyPasswordChangeSessions(
        sessionsRef.current,
        shouldRevokeOthers,
      );
      if (result.revokedCount > 0) {
        sessionsRef.current = result.remaining;
        setSessions(result.remaining);
        setSessionNotice(
          `Sebanyak ${result.revokedCount} sesi di perangkat lain diakhiri otomatis setelah kata sandi diganti.`,
        );
      }
      return result.revokedCount;
    },
    [],
  );

  return (
    <div className="space-y-6">
      {sessionNotice ? (
        <Alert variant="success" className="p-4">
          <CheckCircleIcon className="size-4.5 shrink-0" />
          <AlertTitle className="text-sm font-semibold">
            Pembaruan Sesi Perangkat
          </AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span>{sessionNotice}</span>
            <button
              type="button"
              onClick={() => setSessionNotice(null)}
              className="font-medium underline hover:opacity-80"
            >
              Tutup
            </button>
          </AlertDescription>
        </Alert>
      ) : null}

      {/* 1. Informasi Akun & Username Terkunci (BR-12) */}
      <AdminInfoCard initialData={initialData.account} />

      {/* 2. Alamat Kantor Kelurahan (khusus Admin Kelurahan) */}
      {initialData.address ? (
        <AdminAddressCard initialData={initialData.address} />
      ) : null}

      {/* 3. Keamanan & Ganti Kata Sandi Sendiri (FS-09 & TBD-13) */}
      <ChangePasswordCard
        accountRoleLabel={initialData.account.roleLabel}
        otherSessionsCount={otherSessionsCount}
        onPasswordChanged={handlePasswordChanged}
      />

      {/* 4. Sesi Aktif Multi-Perangkat & Timeout 30 Menit (FS-02 & FS-09) */}
      <ActiveSessionsCard
        sessions={sessions}
        sessionTimeoutMinutes={initialData.sessionTimeoutMinutes}
        onRevokeSession={handleRevokeSession}
        onRevokeAllOtherSessions={handleRevokeAllOtherSessions}
      />
    </div>
  );
}
