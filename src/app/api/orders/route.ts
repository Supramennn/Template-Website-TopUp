import { NextResponse } from "next/server";

import { createGuestOrder } from "@/lib/orders/create";
import { OrderError } from "@/lib/orders/errors";
import { limitOrderCreation } from "@/lib/ratelimit";
import { getClientIp } from "@/lib/request";
import { verifyTurnstile } from "@/lib/turnstile";
import { checkoutSchema, zodFieldErrors } from "@/lib/validation/checkout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(
  body: Record<string, unknown>,
  status: number,
  headers?: HeadersInit,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);

  const rateLimit = await limitOrderCreation(ip);
  if (!rateLimit.success) {
    const retryAfter = Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000));
    return json(
      {
        error:
          "Terlalu banyak percobaan. Tunggu sebentar sebelum membuat pesanan lagi.",
        code: "RATE_LIMITED",
      },
      429,
      { "Retry-After": String(retryAfter) },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json(
      { error: "Body permintaan tidak valid.", code: "INVALID_JSON" },
      400,
    );
  }

  const parsed = checkoutSchema.safeParse(payload);
  if (!parsed.success) {
    return json(
      {
        error: "Data checkout belum lengkap atau tidak valid.",
        code: "VALIDATION_ERROR",
        fieldErrors: zodFieldErrors(parsed.error),
      },
      400,
    );
  }

  const captchaValid = await verifyTurnstile(
    parsed.data.turnstileToken,
    ip,
  );

  if (!captchaValid) {
    return json(
      {
        error:
          "Verifikasi keamanan gagal atau kedaluwarsa. Muat ulang halaman lalu coba lagi.",
        code: "CAPTCHA_FAILED",
      },
      400,
    );
  }

  try {
    const result = await createGuestOrder(parsed.data);

    return json(
      {
        orderCode: result.orderCode,
        status: result.status,
        existing: result.existing,
      },
      result.existing ? 200 : 201,
    );
  } catch (error) {
    if (error instanceof OrderError) {
      return json(
        {
          error: error.message,
          code: error.code,
          fieldErrors: error.fieldErrors,
        },
        error.status,
      );
    }

    console.error("Gagal membuat order.", error);
    return json(
      {
        error:
          "Pesanan belum berhasil dibuat. Silakan coba lagi beberapa saat lagi.",
        code: "INTERNAL_ERROR",
      },
      500,
    );
  }
}
