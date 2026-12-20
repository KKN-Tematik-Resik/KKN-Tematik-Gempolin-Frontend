"use client";

import { useState, useTransition } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { useRouter } from "@/i18n/navigation";
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  DocIcon,
  DownloadIcon,
  UploadIcon,
} from "@/icons";
import { confirmImport, stageImport } from "@/lib/import/actions";
import {
  formatImportFileSize,
  importStatusLabel,
  importUploadSchema,
  type DatasetType,
  type ImportBatch,
} from "@/lib/import/schemas";
import type { SourceStatusItem } from "@/types/sinkronisasi";
import { cn, formatNumber } from "@/utils";
import ImportIssuesTable from "./import-issues-table";

interface ImportDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  source: SourceStatusItem | null;
  datasetType: DatasetType;
  onSuccess?: (fileName: string) => void;
}

export default function ImportDialog({
  isOpen,
  onOpenChange,
  source,
  datasetType,
  onSuccess,
}: ImportDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [step, setStep] = useState<"upload" | "review">("upload");
  const [batch, setBatch] = useState<ImportBatch | null>(null);
  const [ackWarnings, setAckWarnings] = useState(false);
  const [coverageConflict, setCoverageConflict] = useState<string | null>(null);
  const [acceptCoverage, setAcceptCoverage] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const resetState = () => {
    setSelectedFile(null);
    setFileError(null);
    setIsDragging(false);
    setStep("upload");
    setBatch(null);
    setAckWarnings(false);
    setCoverageConflict(null);
    setAcceptCoverage(false);
    setActionError(null);
  };

  const acceptFile = (file: File) => {
    const check = importUploadSchema.safeParse({ dataset_type: datasetType, file });
    setActionError(null);
    if (!check.success) {
      setFileError(check.error.issues[0].message);
      setSelectedFile(null);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) acceptFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) acceptFile(file);
  };

  const handleStage = () => {
    if (!selectedFile) return;
    const formData = new FormData();
    formData.set("dataset_type", datasetType);
    formData.set("file", selectedFile);
    setActionError(null);
    startTransition(async () => {
      const result = await stageImport(formData);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setBatch(result.data);
      setStep("review");
    });
  };

  const handleConfirmImport = () => {
    if (!batch || !selectedFile) return;
    const fileName = selectedFile.name;
    setActionError(null);
    startTransition(async () => {
      const result = await confirmImport(batch.id, {
        acknowledge_warnings: ackWarnings,
        accept_coverage_change: acceptCoverage,
      });
      if (result.ok) {
        onSuccess?.(fileName);
        resetState();
        onOpenChange(false);
        router.refresh();
        return;
      }
      if (result.code === "coverage_conflict") {
        setCoverageConflict(result.message);
        return;
      }
      setActionError(result.message);
    });
  };

  const handleOpenChange = (open: boolean) => {
    if (isPending) return;
    if (!open) resetState();
    onOpenChange(open);
  };

  const needsAck = (batch?.flagged_rows ?? 0) > 0;
  const canConfirm =
    batch?.status === "staged" &&
    !isPending &&
    (!needsAck || ackWarnings) &&
    (!coverageConflict || acceptCoverage);
  const showWideDialog = step === "review" && (batch?.issues.length ?? 0) > 0;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[90vh] max-w-[calc(100%-2rem)] overflow-y-auto rounded-3xl p-6 sm:p-8",
          showWideDialog ? "sm:max-w-2xl" : "sm:max-w-146",
        )}
      >
        <DialogHeader className="gap-1.5 text-start">
          <DialogTitle className="text-xl font-semibold text-gray-800 sm:text-2xl dark:text-white/90">
            {step === "review"
              ? "Hasil Pemeriksaan Berkas"
              : "Impor Data Pembaruan"}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500 dark:text-gray-400">
            {step === "review"
              ? "Tinjau hasil pemeriksaan sebelum data aktif diganti."
              : "Unggah berkas spreadsheet Excel (.xlsx). Sistem memeriksa isinya sebelum data diperbarui."}
          </DialogDescription>
        </DialogHeader>

        {step === "upload" ? (
          <div className="mt-5 space-y-4.5">
            {/* 1. Sumber Data Tujuan */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Sumber Data Tujuan
              </span>
              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-white/2">
                <p className="text-sm font-semibold text-gray-800 dark:text-white/90">
                  {source?.namaSumber ?? "Rekap Pengolahan Gempolin"}
                </p>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>{source?.kategori ?? "Operasional Timbangan KSM"}</span>
                  <span>·</span>
                  <span>Siklus: {source?.frekuensi ?? "Mingguan"}</span>
                </div>
              </div>
            </div>

            {/* 2. Unduh Template Bantuan */}
            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-white/2">
              <div className="flex items-center gap-2.5">
                <DocIcon className="size-5 text-gray-500 dark:text-gray-400" />
                <div>
                  <p className="text-xs font-semibold text-gray-800 dark:text-white/90">
                    Belum memiliki format berkas?
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Unduh template resmi sesuai standar sistem
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="default"
                className="gap-1.5"
              >
                <DownloadIcon className="size-3.5" />
                <span>Unduh Template</span>
              </Button>
            </div>

            {/* 3. Area Unggah Berkas */}
            <Field className="space-y-1.5">
              <FieldLabel>
                Berkas Spreadsheet (.xlsx)
                <span className="text-red-500">*</span>
              </FieldLabel>

              {selectedFile ? (
                <div className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50/50 p-4 dark:border-brand-900/40 dark:bg-brand-950/20">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-400">
                      <DocIcon className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800 dark:text-white/90">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
                        Ukuran: {formatImportFileSize(selectedFile.size)} • Format valid
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={() => {
                      setSelectedFile(null);
                      setFileError(null);
                    }}
                  >
                    Ganti
                  </Button>
                </div>
              ) : (
                <label
                  htmlFor="file-upload-input"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
                    isDragging
                      ? "border-brand-500 bg-brand-50/50 dark:border-brand-400 dark:bg-brand-950/20"
                      : "border-gray-300 bg-gray-50/50 hover:border-brand-500 hover:bg-brand-50/30 dark:border-gray-700 dark:bg-white/2 dark:hover:border-brand-500/50",
                  )}
                >
                  <input
                    id="file-upload-input"
                    type="file"
                    accept=".xlsx"
                    className="sr-only"
                    onChange={handleFileSelect}
                  />
                  <div className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition-transform group-hover:scale-105 dark:bg-brand-950/40 dark:text-brand-400">
                    <UploadIcon className="size-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-white/90">
                    Pilih berkas atau seret berkas ke sini
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Format berkas: Excel (.xlsx) • Ukuran maksimal: 10 MB
                  </p>
                </label>
              )}

              {fileError ? (
                <Alert variant="destructive" className="mt-2">
                  <AlertIcon />
                  <AlertTitle className="text-xs font-semibold">
                    Berkas tidak valid
                  </AlertTitle>
                  <AlertDescription className="text-xs">
                    {fileError}
                  </AlertDescription>
                </Alert>
              ) : null}
            </Field>

            {/* 4. Pratinjau Data — isi baris menunggu dukungan backend/parser; tanpa data contoh */}
            {selectedFile ? (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Pratinjau Data yang Akan Diimpor
                </span>
                <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  Pratinjau isi berkas belum tersedia. Ringkasan baris valid, ditandai, dan ditolak
                  tampil setelah berkas diperiksa.
                </p>
              </div>
            ) : null}

            {actionError ? (
              <Alert variant="destructive" role="alert">
                <AlertIcon />
                <AlertDescription className="text-xs">{actionError}</AlertDescription>
              </Alert>
            ) : null}

            {/* Footer Langkah 1 */}
            <DialogFooter className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={() => handleOpenChange(false)}
                  >
                    Batal
                  </Button>
                }
              />
              <Button
                type="button"
                variant="default"
                size="default"
                disabled={!selectedFile || isPending}
                onClick={handleStage}
                className="gap-2"
              >
                <UploadIcon className="size-4" />
                <span>{isPending ? "Memeriksa berkas…" : "Unggah & Periksa"}</span>
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="mt-5 space-y-4.5">
            {/* Ringkasan Hasil Pemeriksaan */}
            <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-gray-50/70 text-xs dark:divide-gray-800 dark:border-gray-800 dark:bg-white/2">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-gray-500 dark:text-gray-400">Sumber Data</span>
                <span className="text-end font-semibold text-gray-800 dark:text-white/90">
                  {source?.namaSumber ?? "-"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-gray-500 dark:text-gray-400">Nama Berkas</span>
                <span className="truncate text-end font-semibold text-gray-800 dark:text-white/90">
                  {selectedFile?.name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-gray-500 dark:text-gray-400">Status</span>
                <span className="font-semibold text-gray-800 dark:text-white/90">
                  {batch ? importStatusLabel(batch.status) : "-"}
                </span>
              </div>
              <div className="grid grid-cols-3 divide-x divide-gray-200 dark:divide-gray-800">
                {[
                  { label: "Baris valid", value: batch?.valid_rows ?? 0, tone: "text-green-700 dark:text-green-400" },
                  { label: "Ditandai", value: batch?.flagged_rows ?? 0, tone: "text-amber-700 dark:text-amber-400" },
                  { label: "Ditolak", value: batch?.rejected_rows ?? 0, tone: "text-red-700 dark:text-red-400" },
                ].map((item) => (
                  <div key={item.label} className="px-4 py-3 text-center">
                    <p className="text-gray-500 dark:text-gray-400">{item.label}</p>
                    <p className={cn("mt-0.5 text-base font-bold tabular-nums", item.tone)}>
                      {formatNumber(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {batch && batch.issues.length > 0 ? <ImportIssuesTable issues={batch.issues} /> : null}

            {batch?.status === "duplicate" ? (
              <Alert variant="info">
                <AlertIcon />
                <AlertDescription className="text-xs">
                  Berkas ini sama dengan data yang sedang aktif. Tidak ada data yang diubah.
                </AlertDescription>
              </Alert>
            ) : batch && batch.status !== "staged" ? (
              <Alert variant="destructive">
                <AlertIcon />
                <AlertDescription className="text-xs">
                  Berkas ini tidak dapat diterbitkan. Perbaiki isi berkas sesuai keterangan lalu unggah ulang.
                </AlertDescription>
              </Alert>
            ) : (
              <Alert variant="warning" className="p-4">
                <AlertIcon />
                <AlertTitle className="text-sm font-semibold">Peringatan Tindakan Krusial</AlertTitle>
                <AlertDescription className="mt-1 text-xs leading-relaxed text-amber-900 dark:text-amber-200/90">
                  Menerbitkan berkas ini akan mengganti seluruh data aktif untuk sumber ini dan langsung
                  memengaruhi tampilan dashboard.
                </AlertDescription>
              </Alert>
            )}

            {needsAck ? (
              <label className="flex items-start gap-2.5 text-xs text-gray-700 dark:text-gray-300">
                <Checkbox
                  checked={ackWarnings}
                  onCheckedChange={(v) => setAckWarnings(v === true)}
                  disabled={isPending}
                />
                <span>Saya memahami peringatan pada baris yang ditandai.</span>
              </label>
            ) : null}

            {coverageConflict ? (
              <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <p role="alert">{coverageConflict}</p>
                <label className="flex items-start gap-2.5">
                  <Checkbox
                    checked={acceptCoverage}
                    onCheckedChange={(v) => setAcceptCoverage(v === true)}
                    disabled={isPending}
                  />
                  <span>Saya setuju mengganti data dengan periode yang berbeda.</span>
                </label>
              </div>
            ) : null}

            {actionError ? (
              <Alert variant="destructive" role="alert">
                <AlertIcon />
                <AlertDescription className="text-xs">{actionError}</AlertDescription>
              </Alert>
            ) : null}

            {/* Footer Langkah 2 */}
            <DialogFooter className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="default"
                disabled={isPending}
                onClick={() => {
                  setStep("upload");
                  setBatch(null);
                  setCoverageConflict(null);
                  setAcceptCoverage(false);
                  setAckWarnings(false);
                }}
                className="gap-1.5"
              >
                <ArrowLeftIcon className="size-4" />
                <span>Unggah Berkas Lain</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="default"
                disabled={!canConfirm}
                onClick={handleConfirmImport}
                className="gap-2"
              >
                {isPending ? null : <CheckCircleIcon className="size-4" />}
                <span>{isPending ? "Menerbitkan…" : "Ya, Terbitkan Data"}</span>
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
