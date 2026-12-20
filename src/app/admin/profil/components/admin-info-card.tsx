import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { LockIcon } from "@/icons";
import type { PersonalInfo } from "@/types/profil";
import { getInitials } from "@/utils";

export interface AdminInfoCardProps {
  initialData: PersonalInfo;
}

export default function AdminInfoCard({ initialData }: AdminInfoCardProps) {
  const initials = getInitials(initialData.fullName) || "AG";
  const isSuperAdmin = initialData.role === "superadmin";

  return (
    <Card className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
      {/* Header: Title & Role Badge */}
      <div className="flex flex-wrap items-center gap-2.5">
        <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
          Informasi Akun
        </h3>
        <Badge
          variant="light"
          color={isSuperAdmin ? "primary" : "success"}
          size="sm"
        >
          {initialData.roleLabel}
        </Badge>
      </div>

      {/* Profile Avatar & Basic Meta */}
      <div className="mt-4 flex items-center gap-4 sm:gap-6">
        <Avatar className="size-16 shrink-0 rounded-2xl ring-2 ring-brand-500/20 sm:size-20">
          <AvatarFallback className="rounded-2xl bg-brand-700 text-xl font-bold text-white sm:text-2xl dark:bg-brand-700 dark:text-white">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="flex flex-col gap-1">
          <h4 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
            {initialData.fullName}
          </h4>

          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            <span className="inline-flex items-center gap-1 font-mono text-gray-700 dark:text-gray-300">
              @{initialData.username}
            </span>
            <span className="inline-block h-3.5 w-px bg-gray-300 dark:bg-gray-700" />
            <span>{initialData.location}</span>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Nama Pengguna
          </p>
          <p className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-gray-800 sm:text-base dark:text-white/90">
            <span>{initialData.username}</span>
            <LockIcon className="size-3.5 shrink-0 text-gray-400 dark:text-gray-500" />
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Deskripsi Tugas
          </p>
          <p className="text-sm font-medium text-gray-800 sm:text-base dark:text-white/90">
            {initialData.bio || "-"}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Alamat Email Dinas
          </p>
          <p className="text-sm font-medium text-gray-800 sm:text-base dark:text-white/90">
            {initialData.email || "-"}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            Nomor Telepon Kantor
          </p>
          <p className="text-sm font-medium tabular-nums text-gray-800 sm:text-base dark:text-white/90">
            {initialData.phone || "-"}
          </p>
        </div>
      </div>
    </Card>
  );
}
