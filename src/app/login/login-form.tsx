"use client";

import ItenasResikBadge from "@/components/common/itenas-resik-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import { loginSchema, type LoginFormData } from "@/lib/auth/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { login } from "./actions";

interface LoginFormProps {
  expired: boolean;
}

export default function LoginForm({ expired }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setFocus,
    resetField,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const handleUsernameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      setFocus("password");
    }
  };

  const onSubmit = (values: LoginFormData) => {
    setFormError(null);
    startTransition(async () => {
      // Sukses → server me-redirect; yang kembali ke sini hanya kegagalan.
      const result = await login(values);
      setFormError(result.message);
      resetField("password");
    });
  };

  return (
    <div className="w-full rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-lg sm:p-8 dark:border-gray-800 dark:bg-gray-900">
      <div className="text-center">
        <div className="relative mx-auto mb-4 h-9 w-28">
          <Image
            src="/images/logo/itenas-resik-light.png"
            alt="Logo Itenas Resik"
            width={224}
            height={78}
            className="h-9 w-28 object-contain dark:hidden"
            loading="eager"
          />
          <Image
            src="/images/logo/itenas-resik-dark.png"
            alt="Logo Itenas Resik"
            width={224}
            height={78}
            className="hidden h-9 w-28 object-contain dark:block"
            loading="eager"
          />
        </div>
        <h1 className="text-title-sm font-bold text-gray-900 dark:text-white sm:text-title-md">
          Login Petugas
        </h1>
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          Gempolin · Sistem Informasi Pengelolaan Sampah Kelurahan Gempolsari
        </p>
      </div>

      {expired && !formError ? (
        <Alert variant="warning" className="mt-6">
          <AlertIcon />
          <AlertDescription>Sesi Anda telah berakhir. Silakan masuk kembali.</AlertDescription>
        </Alert>
      ) : null}

      {formError ? (
        <Alert variant="destructive" role="alert" className="mt-6">
          <AlertIcon />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 space-y-4 sm:space-y-5"
      >
        <Field>
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="Masukkan Username"
            aria-invalid={errors.username ? "true" : undefined}
            onKeyDown={handleUsernameKeyDown}
            {...register("username")}
          />
          <FieldError errors={[errors.username]} />
        </Field>

        <Field>
          <Label htmlFor="password">Kata Sandi</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              aria-invalid={errors.password ? "true" : undefined}
              className="pe-11"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 end-0 flex min-h-10 w-11 items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
              }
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

        <Button type="submit" className="w-full" size="lg" disabled={isPending}>
          {isPending ? "Memproses…" : "Masuk"}
        </Button>
      </form>

      <div className="mt-6 flex justify-center border-t border-gray-100 pt-5 dark:border-gray-800">
        <ItenasResikBadge />
      </div>
    </div>
  );
}
