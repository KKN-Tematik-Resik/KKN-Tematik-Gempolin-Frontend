"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertIcon } from "@/icons";
import type { ArticleRecord } from "@/types/article";

interface DeleteArticleModalProps {
  articleData: ArticleRecord | null;
  onClose: () => void;
  onConfirm: (id: string) => void;
}

export default function DeleteArticleModal({
  articleData,
  onClose,
  onConfirm,
}: DeleteArticleModalProps) {
  if (!articleData) return null;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400">
              <AlertIcon className="size-5" />
            </div>
            <div>
              <DialogTitle>Hapus Aktivitas</DialogTitle>
              <DialogDescription>
                Aktivitas yang dihapus tidak lagi tampil kepada masyarakat.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 text-sm text-gray-600 dark:text-gray-300">
          Apakah Anda yakin ingin menghapus aktivitas{" "}
          <span className="font-semibold text-gray-900 dark:text-white">
            &ldquo;{articleData.title}&rdquo;
          </span>
          ?
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              onConfirm(articleData.id);
              onClose();
            }}
          >
            Ya, Hapus
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
