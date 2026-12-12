import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { reportServerError } from "@/lib/monitoring";
import { SupplierConfigError } from "@/lib/supplier";
import { syncSupplierProducts } from "@/lib/supplier/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function authorize(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV !== "production") return null;
    return NextResponse.json(
      { error: "Cron belum dikonfigurasi." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (
    !safeEqual(
      request.headers.get("authorization") ?? "",
      `Bearer ${secret}`,
    )
  ) {
    return NextResponse.json(
      { error: "Tidak diizinkan." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  return null;
}

export async function GET(request: Request) {
  const denied = authorize(request);
  if (denied) return denied;

  try {
    const result = await syncSupplierProducts();
    return NextResponse.json(
      { ok: true, ...result },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof SupplierConfigError) {
      return NextResponse.json(
        { error: "Adapter supplier belum siap untuk sinkronisasi." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    reportServerError("Cron sinkronisasi produk gagal.", error);
    return NextResponse.json(
      { error: "Sinkronisasi produk gagal." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
