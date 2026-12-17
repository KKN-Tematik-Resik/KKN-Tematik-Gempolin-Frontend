import { z } from "zod";

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Kata sandi saat ini wajib diisi"),
    new_password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter")
      .regex(/[A-Z]/, "Kata sandi harus mengandung minimal 1 huruf kapital")
      .regex(/[0-9]/, "Kata sandi harus mengandung minimal 1 angka"),
    new_password_confirmation: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
    /** FS-09 / TBD-13: perlakuan sesi perangkat lain saat kata sandi diganti */
    revoke_other_sessions: z.boolean(),
  })
  .refine((data) => data.new_password === data.new_password_confirmation, {
    message: "Konfirmasi kata sandi tidak cocok dengan kata sandi baru",
    path: ["new_password_confirmation"],
  })
  .refine((data) => data.current_password !== data.new_password, {
    message: "Kata sandi baru tidak boleh sama dengan kata sandi saat ini",
    path: ["new_password"],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
