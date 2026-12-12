import { z } from "zod";

import { normalizePhone, PHONE_REGEX } from "./phone";

export const checkoutSchema = z.object({
  productId: z.string({ error: "Produk wajib dipilih." }).uuid("Produk tidak valid."),
  targetData: z.record(z.string(), z.string().max(100, "Data akun maksimal 100 karakter."), {
    error: "Data akun tidak valid.",
  }),
  contactPhone: z
    .string({ error: "Nomor WhatsApp wajib diisi." })
    .trim()
    .min(8, "Nomor WhatsApp wajib diisi.")
    .max(20, "Nomor WhatsApp terlalu panjang.")
    .refine((value) => PHONE_REGEX.test(value.replace(/[\s().-]/g, "")), {
      message: "Format nomor WhatsApp tidak valid.",
    })
    .transform(normalizePhone),
  contactEmail: z
    .string({ error: "Email tidak valid." })
    .trim()
    .max(254, "Email terlalu panjang.")
    .optional()
    .transform((value) => (value ? value.toLowerCase() : ""))
    .refine(
      (value) =>
        value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value),
      { message: "Format email tidak valid." },
    ),
  idempotencyKey: z
    .string({ error: "Idempotency key wajib dikirim." })
    .uuid("Idempotency key tidak valid."),
  turnstileToken: z.string().max(4096).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export function zodFieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }

  return fields;
}
