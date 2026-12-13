"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useRouter } from "@/i18n/navigation";
import { AlertIcon, CheckCircleIcon, EyeCloseIcon, EyeIcon, LockIcon } from "@/icons";
import { changeSuperadminPassword } from "@/lib/superadmin/actions";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { changePasswordSchema, type ChangePasswordFormData } from "./schema";

export interface ChangePasswordCardProps {
  otherSessionsCount: number;
  /** Endpoint ganti sandi Admin Kelurahan belum tersedia → form tampil nonaktif. */
  disabled?: boolean;
}

const FIELDS = ["current_password", "new_password", "new_password_confirmation", "revoke_other_sessions"] as const;
const isFormField = (key: string): key is (typeof FIELDS)[number] =>
  (FIELDS as readonly string[]).includes(key);

export default function ChangePasswordCard({
  otherSessionsCount,
  disabled = false,
}: ChangePasswordCardProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      new_password_confirmation: "",
      revoke_other_sessions: true,
    },
    mode: "onTouched",
  });

  const onSubmit = async (values: ChangePasswordFormData) => {
    setSuccessMessage(null);
    setFormError(null);
    const result = await changeSuperadminPassword(values);
    if (!result.ok) {
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        if (isFormField(field)) setError(field, { message });
      }
      setFormError(result.message);
      return;
    }
    setSuccessMessage(result.message);
    reset({
      current_password: "",
      new_password: "",
      new_password_confirmation: "",
      revoke_other_sessions: values.revoke_other_sessions,
    });
    router.refresh(); // daftar sesi bisa berubah bila sesi lain dikeluarkan
  };

  return (
    <Card className="flex flex-col justify-between border border-gray-200 p-5 sm:p-6 lg:p-7 dark:border-gray-800">
      <div>
        <CardHeader className="border-b border-gray-100 pb-4 dark:border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400">
              <LockIcon className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
                Keamanan &amp; Ganti Kata Sandi
              </CardTitle>
              <CardDescription className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
                Perbarui kata sandi akun sendiri secara berkala untuk menjaga
                keamanan akses
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        {successMessage ? (
          <div className="mt-4">
            <Alert variant="success" className="p-3.5">
              <CheckCircleIcon className="size-4" />
              <AlertTitle className="text-sm font-semibold">
                Kata Sandi Diperbarui
              </AlertTitle>
              <AlertDescription className="text-xs sm:text-sm">
                {successMessage}
              </AlertDescription>
            </Alert>
          </div>
        ) : null}

        {formError ? (
          <div className="mt-4">
            <Alert variant="destructive" className="p-3.5" role="alert">
              <AlertIcon className="size-4" />
              <AlertDescription className="text-xs sm:text-sm">{formError}</AlertDescription>
            </Alert>
          </div>
        ) : null}

        {disabled ? (
          <div className="mt-4">
            <Alert variant="warning" className="p-3.5">
              <AlertIcon className="size-4" />
              <AlertDescription className="text-xs sm:text-sm">
                Penggantian kata sandi Admin Kelurahan belum tersedia. Untuk sementara hubungi Superadmin.
              </AlertDescription>
            </Alert>
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-5"
          noValidate
        >
          <fieldset disabled={disabled} className="space-y-4 disabled:opacity-60">
          {/* Kata Sandi Saat Ini */}
          <Field
            data-invalid={Boolean(errors.current_password)}
            className="gap-1.5"
          >
            <FieldLabel htmlFor="current_password">
              Kata Sandi Saat Ini
            </FieldLabel>
            <div className="relative">
              <Input
                id="current_password"
                type={showCurrentPassword ? "text" : "password"}
                {...register("current_password")}
                placeholder="Masukkan kata sandi saat ini"
                aria-invalid={errors.current_password ? "true" : undefined}
                className="pe-11"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={
                  showCurrentPassword
                    ? "Sembunyikan kata sandi saat ini"
                    : "Tampilkan kata sandi saat ini"
                }
              >
                {showCurrentPassword ? (
                  <EyeCloseIcon className="size-4.5" />
                ) : (
                  <EyeIcon className="size-4.5" />
                )}
              </button>
            </div>
            <FieldError errors={[errors.current_password]} />
          </Field>

          {/* Kata Sandi Baru */}
          <Field data-invalid={Boolean(errors.new_password)} className="gap-1.5">
            <FieldLabel htmlFor="new_password">Kata Sandi Baru</FieldLabel>
            <div className="relative">
              <Input
                id="new_password"
                type={showNewPassword ? "text" : "password"}
                {...register("new_password")}
                placeholder="Minimal 8 karakter, 1 huruf kapital, 1 angka"
                aria-invalid={errors.new_password ? "true" : undefined}
                className="pe-11"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={
                  showNewPassword
                    ? "Sembunyikan kata sandi baru"
                    : "Tampilkan kata sandi baru"
                }
              >
                {showNewPassword ? (
                  <EyeCloseIcon className="size-4.5" />
                ) : (
                  <EyeIcon className="size-4.5" />
                )}
              </button>
            </div>
            <FieldError errors={[errors.new_password]} />
          </Field>

          {/* Konfirmasi Kata Sandi Baru */}
          <Field
            data-invalid={Boolean(errors.new_password_confirmation)}
            className="gap-1.5"
          >
            <FieldLabel htmlFor="new_password_confirmation">
              Konfirmasi Kata Sandi Baru
            </FieldLabel>
            <div className="relative">
              <Input
                id="new_password_confirmation"
                type={showConfirmPassword ? "text" : "password"}
                {...register("new_password_confirmation")}
                placeholder="Ketik ulang kata sandi baru"
                aria-invalid={errors.new_password_confirmation ? "true" : undefined}
                className="pe-11"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={
                  showConfirmPassword
                    ? "Sembunyikan konfirmasi kata sandi"
                    : "Tampilkan konfirmasi kata sandi"
                }
              >
                {showConfirmPassword ? (
                  <EyeCloseIcon className="size-4.5" />
                ) : (
                  <EyeIcon className="size-4.5" />
                )}
              </button>
            </div>
            <FieldError errors={[errors.new_password_confirmation]} />
          </Field>

          {/* FS-09 / TBD-13: Perlakuan sesi perangkat lain saat kata sandi diganti */}
          <div className="rounded-xl border border-gray-200/80 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-white/[0.02]">
            <Controller
              name="revoke_other_sessions"
              control={control}
              render={({ field }) => (
                <label
                  htmlFor="revoke_other_sessions"
                  className="flex cursor-pointer items-start gap-3"
                >
                  <Checkbox
                    id="revoke_other_sessions"
                    checked={field.value}
                    onCheckedChange={(checked) =>
                      field.onChange(Boolean(checked))
                    }
                    className="mt-0.5"
                  />
                  <span className="space-y-0.5 text-xs">
                    <span className="block font-medium text-gray-800 dark:text-gray-200">
                      Akhiri seluruh sesi di perangkat lain setelah kata sandi
                      diganti
                    </span>
                    <span className="block text-gray-500 tabular-nums dark:text-gray-400">
                      {otherSessionsCount > 0
                        ? `Saat ini ada ${otherSessionsCount} perangkat lain yang aktif. Sesi perangkat ini tetap dipertahankan.`
                        : "Saat ini hanya perangkat ini yang aktif."}
                    </span>
                  </span>
                </label>
              )}
            />
          </div>

          <div className="rounded-lg bg-gray-50 p-3 text-xs text-gray-500 dark:bg-gray-800/40 dark:text-gray-400">
            <p className="font-medium text-gray-700 dark:text-gray-300">
              Syarat Kata Sandi:
            </p>
            <ul className="mt-1 list-inside list-disc space-y-0.5">
              <li>Minimal 8 karakter</li>
              <li>Mengandung minimal 1 huruf kapital (A–Z)</li>
              <li>Mengandung minimal 1 angka (0–9)</li>
              <li>Berbeda dari kata sandi saat ini</li>
            </ul>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? "Menyimpan Perubahan..." : "Simpan Kata Sandi"}
            </Button>
          </div>
          </fieldset>
        </form>
      </div>
    </Card>
  );
}
