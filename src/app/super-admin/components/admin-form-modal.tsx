"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import { createAdmin, updateAdmin } from "@/lib/superadmin/actions";
import {
  adminCreateSchema,
  adminUpdateSchema,
  type AdminCreateData,
  type AdminCreateInput,
  type AdminUpdateData,
  type AdminUser,
} from "@/lib/superadmin/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

interface AdminFormModalProps {
  mode: "create" | "edit";
  adminData: AdminUser | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const FIELDS = ["name", "username", "email", "password", "password_confirmation", "is_active"] as const;
const isFormField = (key: string): key is (typeof FIELDS)[number] =>
  (FIELDS as readonly string[]).includes(key);

export default function AdminFormModal({
  mode,
  adminData,
  onClose,
  onSaved,
}: AdminFormModalProps) {
  const isEdit = mode === "edit";
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal di-remount per admin (key di shell), jadi defaultValues cukup dihitung sekali.
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AdminCreateInput, unknown, AdminCreateData | AdminUpdateData>({
    resolver: zodResolver(isEdit ? adminUpdateSchema : adminCreateSchema),
    defaultValues: {
      name: adminData?.name ?? "",
      username: adminData?.username ?? "",
      email: adminData?.email ?? "",
      password: "",
      password_confirmation: "",
      is_active: adminData?.is_active ?? true,
    },
  });
  const isActive = useWatch({ control, name: "is_active" });

  // Server Action memvalidasi ulang nilai mentah form (bukan hasil transform zod).
  const onSubmit = handleSubmit(async () => {
    setFormError(null);
    const values = getValues();
    const result =
      isEdit && adminData ? await updateAdmin(adminData.id, values) : await createAdmin(values);
    if (result.ok) {
      onSaved(result.message);
      return;
    }
    for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
      if (isFormField(field)) setError(field, { message });
    }
    setFormError(result.message);
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent className="max-h-9/10 overflow-y-auto overscroll-contain sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Akun Admin" : "Tambah Akun Admin"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui informasi akun Admin Kelurahan."
              : "Buat akun baru untuk Admin Kelurahan Gempolsari."}
          </DialogDescription>
        </DialogHeader>

        <form id="admin-form" onSubmit={onSubmit} noValidate className="space-y-4 py-2">
          {formError ? (
            <Alert variant="destructive" role="alert">
              <AlertIcon />
              <AlertDescription className="text-xs">{formError}</AlertDescription>
            </Alert>
          ) : null}

          {/* Nama Lengkap */}
          <Field>
            <Label htmlFor="name">Nama Lengkap</Label>
            <Input
              id="name"
              placeholder="Contoh: Budi Santoso"
              aria-invalid={errors.name ? true : undefined}
              {...register("name")}
            />
            <FieldError errors={[errors.name]} />
          </Field>

          {/* Username (BR-12: tidak dapat diubah setelah dibuat) */}
          <Field>
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              placeholder="Contoh: budi.santoso"
              autoComplete="off"
              disabled={isEdit}
              aria-invalid={errors.username ? true : undefined}
              {...register("username")}
            />
            {isEdit ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Username tidak dapat diubah.
              </p>
            ) : null}
            <FieldError errors={[errors.username]} />
          </Field>

          {/* Email */}
          <Field>
            <Label htmlFor="email">Email (opsional)</Label>
            <Input
              id="email"
              type="email"
              placeholder="nama@contoh.id"
              autoComplete="off"
              aria-invalid={errors.email ? true : undefined}
              {...register("email")}
            />
            <FieldError errors={[errors.email]} />
          </Field>

          {/* Kelurahan — tampilan saja; backend belum menerima field ini */}
          <Field>
            <Label htmlFor="kelurahan">Kelurahan</Label>
            <Input id="kelurahan" value="Gempolsari" disabled readOnly aria-describedby="kelurahan-hint" />
            <FieldDescription id="kelurahan-hint">Belum dapat diubah dari sumber data.</FieldDescription>
          </Field>

          {/* Status */}
          <Field>
            <Label>Status Akun</Label>
            <div className="flex gap-3 pt-1">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="is_active"
                  checked={isActive}
                  onChange={() => setValue("is_active", true)}
                  className="accent-brand-600"
                />
                <Badge variant="light" color="success" size="sm">
                  Aktif
                </Badge>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="is_active"
                  checked={!isActive}
                  onChange={() => setValue("is_active", false)}
                  className="accent-brand-600"
                />
                <Badge variant="light" color="gray" size="sm">
                  Nonaktif
                </Badge>
              </label>
            </div>
          </Field>

          {/* Password */}
          <Field>
            <Label htmlFor="password">
              {isEdit ? "Kata Sandi Baru (opsional)" : "Kata Sandi"}
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder={
                  isEdit ? "Kosongkan jika tidak diubah" : "Minimal 8 karakter"
                }
                autoComplete="new-password"
                className="pe-11"
                aria-invalid={errors.password ? true : undefined}
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 end-0 flex items-center pe-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? (
                  <EyeCloseIcon className="size-5" />
                ) : (
                  <EyeIcon className="size-5" />
                )}
              </button>
            </div>
            <FieldError errors={[errors.password]} />
          </Field>

          {/* Konfirmasi Password */}
          <Field>
            <Label htmlFor="password_confirmation">Konfirmasi Kata Sandi</Label>
            <Input
              id="password_confirmation"
              type={showPassword ? "text" : "password"}
              placeholder="Ulangi kata sandi"
              autoComplete="new-password"
              aria-invalid={errors.password_confirmation ? true : undefined}
              {...register("password_confirmation")}
            />
            <FieldError errors={[errors.password_confirmation]} />
          </Field>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" form="admin-form" disabled={isSubmitting}>
            {isSubmitting ? "Menyimpan…" : isEdit ? "Simpan Perubahan" : "Buat Akun"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
