import { NextResponse } from "next/server";
import { z } from "zod";

import { reportServerError } from "@/lib/monitoring";
import { OrderError } from "@/lib/orders/errors";
import { startSnapPayment } from "@/lib/payments/create";
import { limitOrderLookup } from "@/lib/ratelimit";
import { getClientIp } from "@/lib/request";
import { orderCodeSchema } from "@/lib/validation/order-code";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 10_000;

const bodySchema = z.object({
  orderCode: orderCodeSchema,
});

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);

  const rateLimit = await limitOrderLookup(ip);
  if (!rateLimit.success) {
    const retryAfter = Math.max(
      1,
      Math.ceil((rateLimit.reset - Date.now()) / 1000),
    );

    return NextResponse.json(
      {
        error: "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(retryAfter),
        },
      },
    );
  }

  let payload: unknown;
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);

    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return json(
        { error: "Body permintaan terlalu besar.", code: "PAYLOAD_TOO_LARGE" },
        413,
      );
    }

    const rawBody = await request.text();

    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return json(
        { error: "Body permintaan terlalu besar.", code: "PAYLOAD_TOO_LARGE" },
        413,
      );
    }

    payload = JSON.parse(rawBody);
  } catch {
    return json(
      { error: "Body permintaan tidak valid.", code: "INVALID_JSON" },
      400,
    );
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return json(
      {
        error: "Kode pesanan tidak valid.",
        code: "VALIDATION_ERROR",
      },
      400,
    );
  }

  try {
    const payment = await startSnapPayment(parsed.data.orderCode);

    return json(
      {
        token: payment.token,
        redirectUrl: payment.redirectUrl,
      },
      200,
    );
  } catch (error) {
    if (error instanceof OrderError) {
      return json(
        { error: error.message, code: error.code },
        error.status,
      );
    }

    reportServerError("Gagal memulai pembayaran Snap.", error);
    return json(
      {
        error: "Pembayaran belum dapat dimulai. Silakan coba lagi.",
        code: "INTERNAL_ERROR",
      },
      500,
    );
  }
}
