import { NextResponse } from "next/server";

import { getOrderByCode } from "@/lib/orders/get";
import { limitOrderLookup } from "@/lib/ratelimit";
import { getClientIp } from "@/lib/request";
import { orderCodeSchema } from "@/lib/validation/order-code";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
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

  const { code } = await params;
  const parsed = orderCodeSchema.safeParse(code);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Kode pesanan tidak valid.", code: "INVALID_ORDER_CODE" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const order = await getOrderByCode(parsed.data);

  if (!order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan.", code: "ORDER_NOT_FOUND" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      orderCode: order.order_code,
      status: order.status,
      updatedAt: order.updated_at,
      expiresAt: order.expires_at,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
