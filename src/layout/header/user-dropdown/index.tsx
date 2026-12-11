"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { Link, usePathname } from "@/i18n/navigation";
import { ChevronDownIcon, LogOutIcon, UserCircleIcon } from "@/icons";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";

export default function UserDropdown() {
  const t = useTranslations("userDropdown");
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const isSuperAdminZone = pathname.startsWith("/super-admin");
  const profileHref = isSuperAdminZone ? "/super-admin/profil" : "/admin/profil";
  const displayName = isSuperAdminZone ? "Superadmin" : "Admin Kelurahan";
  const fullName = isSuperAdminZone
    ? "Superadmin Kelurahan Gempolsari"
    : "Admin Kelurahan Gempolsari";
  const email = isSuperAdminZone
    ? "superadmin@gempolsari.bandung.go.id"
    : "admin@gempolsari.bandung.go.id";
  const initials = isSuperAdminZone ? "SA" : "AG";

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger className="dropdown-toggle flex items-center text-gray-700 dark:text-gray-400">
        <Avatar className="me-3 size-10 shrink-0 rounded-lg">
          <AvatarFallback className="rounded-lg bg-brand-600 text-xs font-bold text-white dark:bg-brand-500">
            {initials}
          </AvatarFallback>
        </Avatar>

        <span className="me-1 block text-sm font-medium text-gray-800 dark:text-gray-200">
          {displayName}
        </span>

        <ChevronDownIcon
          className={cn(
            "size-5 text-gray-500 duration-200 dark:text-gray-400",
            isOpen ? "rotate-180" : "rotate-0",
          )}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={12} className="w-65 p-3">
        <div className="px-3 py-2">
          <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
            {fullName}
          </span>
          <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
            {email}
          </span>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem render={<Link href={profileHref} />}>
          <UserCircleIcon className="size-6" />
          {t("editProfile")}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          render={<Link href="/login" />}
        >
          <LogOutIcon />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
