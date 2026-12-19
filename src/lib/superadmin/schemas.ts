// Skema zod superadmin: form akun admin (nama field = nama field API) + respons API.
import { z } from "zod";
import { sourceMetaSchema } from "@/lib/api/report-schemas";

const PASSWORD_MIN = "Kata sandi minimal 8 karakter";
const PASSWORD_MISMATCH = "Konfirmasi kata sandi tidak cocok";

const emptyToNull = (v: string) => (v === "" ? null : v);

const name = z.string().trim().min(1, "Nama lengkap wajib diisi").max(255, "Nama lengkap maksimal 255 karakter");
const email = z
  .string()
  .trim()
  .transform(emptyToNull)
  .pipe(z.email("Format email tidak valid").max(255, "Email maksimal 255 karakter").nullable());

export const adminCreateSchema = z
  .object({
    name,
    username: z.string().trim().min(3, "Username minimal 3 karakter").max(50, "Username maksimal 50 karakter"),
    email,
    password: z.string().min(8, PASSWORD_MIN),
    password_confirmation: z.string(),
    is_active: z.boolean(),
  })
  .refine((d) => d.password === d.password_confirmation, {
    path: ["password_confirmation"],
    message: PASSWORD_MISMATCH,
  });

// BR-12: username tidak bisa diubah. Diterima di input (form yang sama dengan create) lalu dibuang dari output.
export const adminUpdateSchema = z
  .object({
    name,
    username: z.string(),
    email,
    password: z.string().transform(emptyToNull).pipe(z.string().min(8, PASSWORD_MIN).nullable()),
    password_confirmation: z.string().transform(emptyToNull),
    is_active: z.boolean(),
  })
  .refine((d) => d.password === null || d.password === d.password_confirmation, {
    path: ["password_confirmation"],
    message: PASSWORD_MISMATCH,
  })
  .transform((d) => ({
    name: d.name,
    email: d.email,
    password: d.password,
    password_confirmation: d.password_confirmation,
    is_active: d.is_active,
  }));

export type AdminCreateInput = z.input<typeof adminCreateSchema>;
export type AdminCreateData = z.output<typeof adminCreateSchema>;
export type AdminUpdateInput = z.input<typeof adminUpdateSchema>;
export type AdminUpdateData = z.output<typeof adminUpdateSchema>;

// Pesan per field untuk 422 dari backend: teks backend tidak pernah dipakai.
export const ADMIN_FIELD_MESSAGES: Record<string, string> = {
  name: "Nama lengkap belum sesuai.",
  username: "Username sudah digunakan atau belum sesuai.",
  email: "Email sudah digunakan atau belum sesuai.",
  password: "Kata sandi belum memenuhi syarat keamanan.",
  password_confirmation: PASSWORD_MISMATCH,
};

export const adminSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  username: z.string(),
  email: z.string().nullable(),
  role: z.string(),
  is_active: z.boolean(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
  // Belum dikirim backend; kolom tabel tampil "—" sampai tersedia.
  kelurahan: z.string().nullish(),
  last_login_at: z.string().nullish(),
});
export type AdminUser = z.infer<typeof adminSchema>;

export const adminListResponseSchema = z.object({
  data: z.object({ admins: z.array(adminSchema) }),
  meta: z.object({
    current_page: z.int().positive(),
    last_page: z.int().positive(),
    per_page: z.int().positive(),
    total: z.int().nonnegative(),
  }).optional(),
});
export const adminResponseSchema = z.object({ data: z.object({ admin: adminSchema }) });

const latestAdminSchema = adminSchema.omit({ role: true, kelurahan: true, last_login_at: true });
const dashboardSourceSchema = z.object({
  code: z.string(),
  name: z.string(),
  integration_mode: z.string(),
  active: sourceMetaSchema,
  latest_attempt: z.object({
    batch_id: z.int(),
    status: z.string(),
    received_at: z.string().nullable(),
    coverage_start: z.string().nullable(),
    coverage_end: z.string().nullable(),
    valid_rows: z.int().nonnegative(),
    flagged_rows: z.int().nonnegative(),
    rejected_rows: z.int().nonnegative(),
    log_reference: z.string().nullable(),
    performed_by_username: z.string().nullable(),
  }).nullable(),
});

export const superadminDashboardResponseSchema = z.object({
  data: z.object({
    admin_summary: z.object({
      total_admins: z.number().int(),
      active_admins: z.number().int(),
      inactive_admins: z.number().int(),
      latest_admins: z.array(latestAdminSchema).default([]),
    }),
    data_freshness_and_sources: z.array(dashboardSourceSchema)
      .transform((sources) => sources.filter(({ active }) =>
        active.dataset_type === "gempolin_recap" || active.dataset_type === "demography_snapshot",
      ))
      .default([]),
    session_summary: z.object({
      active_sessions_count: z.number().int(),
      current_device: z.string().nullable(),
      last_activity_at: z.string().nullable(),
    }),
  }),
});

export const sessionsResponseSchema = z.object({
  data: z.object({
    sessions: z.array(
      z.object({
        id: z.number().int(),
        device_name: z.string(),
        is_current_device: z.boolean(),
        logged_in_at: z.string().nullable(),
        last_used_at: z.string().nullable(),
        expires_at: z.string().nullable(),
      }),
    ),
  }),
});

export const passwordResponseSchema = z.object({
  data: z.object({ revoked_other_sessions_count: z.number().int() }),
});

export const revokeOthersResponseSchema = z.object({
  data: z.object({ revoked_count: z.number().int() }),
});

// Untuk DELETE yang hanya mengembalikan {success, message}: message sengaja tidak dibaca.
export const okResponseSchema = z.object({ success: z.boolean() });
