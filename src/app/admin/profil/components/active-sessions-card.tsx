"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  CheckCircleIcon,
  GlobeIcon,
  LogOutIcon,
  SystemIcon,
} from "@/icons";
import { logout } from "@/lib/auth/actions";
import { countOtherSessions } from "@/lib/profil-service";
import type { DeviceSession } from "@/types/profil";
import { useTransition } from "react";

export interface ActiveSessionsCardProps {
  sessions: DeviceSession[];
  sessionTimeoutMinutes: number;
  isPending: boolean;
  /** false: tidak ada endpoint untuk mengakhiri sesi tertentu → tombol diganti petunjuk. */
  canManageSessions: boolean;
  onRevokeSession: (sessionId: string) => void;
  onRevokeAllOtherSessions: () => void;
}

export default function ActiveSessionsCard({
  sessions,
  sessionTimeoutMinutes,
  isPending,
  canManageSessions,
  onRevokeSession,
  onRevokeAllOtherSessions,
}: ActiveSessionsCardProps) {
  const [isLoggingOutCurrent, startLogout] = useTransition();

  const otherSessionsCount = countOtherSessions(sessions);

  const handleLogoutCurrent = () => {
    startLogout(() => logout());
  };

  return (
    <Card className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
      {/* Header */}
      <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
        <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
          Sesi Aktif &amp; Perangkat Login
        </h3>
        <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
          {canManageSessions
            ? "Kelola sesi login bersamaan di beberapa perangkat dan akhiri akses per perangkat yang sudah tidak digunakan."
            : "Daftar perangkat yang sedang masuk dengan akun ini."}
        </p>
      </div>

      {/* Ringkasan Jumlah Perangkat Aktif */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span className="tabular-nums">
          Total perangkat aktif:{" "}
          <strong className="font-semibold text-gray-800 dark:text-white/90">
            {sessions.length} perangkat
          </strong>{" "}
          ({otherSessionsCount} perangkat lain)
        </span>
        <span>
          Sesi otomatis berakhir bila tidak ada aktivitas selama{" "}
          <strong className="font-medium tabular-nums text-gray-700 dark:text-gray-300">
            {sessionTimeoutMinutes} menit
          </strong>
          .
        </span>
      </div>

      {/* Daftar Sesi per Perangkat */}
      <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200/80 dark:divide-gray-800 dark:border-gray-800">
        {sessions.length === 0 ? (
          <li className="p-4 text-center text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Daftar sesi perangkat belum tersedia.
          </li>
        ) : null}
        {sessions.map((session) => (
          <li
            key={session.id}
            className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  session.isCurrent
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                    : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                }`}
              >
                {session.deviceType === "desktop" ? (
                  <SystemIcon className="size-5" />
                ) : (
                  <GlobeIcon className="size-5" />
                )}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white/90">
                    {session.deviceName}
                  </p>
                  {session.isCurrent ? (
                    <Badge variant="light" color="success" size="sm">
                      <CheckCircleIcon className="size-3" />
                      <span>Perangkat Ini</span>
                    </Badge>
                  ) : null}
                </div>

                {session.browser || session.location ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {[session.browser, session.location].filter(Boolean).join(" · ")}
                  </p>
                ) : null}

                <p className="text-xs text-gray-400 tabular-nums dark:text-gray-500">
                  Masuk: {session.loginAtWib} · Terakhir aktif:{" "}
                  {session.lastActiveWib}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center sm:ms-4">
              {session.isCurrent ? (
                <span className="text-xs font-medium text-brand-600 dark:text-brand-400">
                  Sesi sedang dipakai
                </span>
              ) : canManageSessions ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => onRevokeSession(session.id)}
                  className="gap-1.5 text-xs"
                >
                  <LogOutIcon className="size-3.5 rtl:rotate-180" />
                  <span>Akhiri Sesi</span>
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {/* Aksi Sesi: Keluar Semua Perangkat Lain & Keluar Perangkat Ini */}
      <div className="mt-5 flex flex-col justify-between gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center dark:border-gray-800">
        {canManageSessions ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={otherSessionsCount === 0 || isPending}
            onClick={onRevokeAllOtherSessions}
            className="gap-2"
          >
            <LogOutIcon className="size-4 rtl:rotate-180" />
            <span>Keluar dari Semua Perangkat Lain</span>
          </Button>
        ) : (
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Untuk mengakhiri sesi di perangkat lain, ganti kata sandi dengan opsi
            &quot;Akhiri seluruh sesi di perangkat lain&quot; tetap dicentang.
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoggingOutCurrent}
          onClick={handleLogoutCurrent}
          className="gap-2 border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10"
        >
          <LogOutIcon className="size-4 rtl:rotate-180" />
          <span>
            {isLoggingOutCurrent
              ? "Mengeluarkan Sesi..."
              : "Keluar dari Perangkat Ini"}
          </span>
        </Button>
      </div>
    </Card>
  );
}
