"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertIcon } from "@/icons";
import { deleteAdmin } from "@/lib/superadmin/actions";
import type { AdminUser } from "@/types/super-admin";
import { useRef, useState, useTransition } from "react";

interface DeleteConfirmModalProps {
  adminData: AdminUser | null;
  onClose: () => void;
  onDeleted: (message: string) => void;
}

export default function DeleteConfirmModal({
  adminData,
  onClose,
  onDeleted,
}: DeleteConfirmModalProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!adminData) return null;

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await deleteAdmin(adminData.id);
      if (result.ok) onDeleted(result.message);
      else setError(result.message);
    });
  };

  return (
    <AlertDialog.Root open onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
      <DialogContent
        initialFocus={cancelRef}
        showCloseButton={false}
        className="max-h-[90dvh] overflow-y-auto break-words sm:max-w-md"
      >
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400">
              <AlertIcon className="size-5" />
            </div>
            <div>
              <DialogTitle>Hapus Akun Admin</DialogTitle>
              <DialogDescription>
                Tindakan ini tidak dapat dibatalkan.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 text-sm text-gray-600 dark:text-gray-300">
          Apakah Anda yakin ingin menghapus akun admin{" "}
          <span className="font-semibold text-gray-900 dark:text-white">
            {adminData.name}
          </span>{" "}
          (<span className="font-mono text-gray-700 dark:text-gray-400">@{adminData.username}</span>)?
        </div>

        {error ? (
          <Alert variant="destructive" role="alert">
            <AlertIcon />
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter className="gap-4">
          <Button ref={cancelRef} variant="outline" onClick={onClose} disabled={isPending}>
            Batal
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={isPending}>
            {isPending ? "Menghapus…" : "Ya, Hapus Akun"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </AlertDialog.Root>
  );
}
