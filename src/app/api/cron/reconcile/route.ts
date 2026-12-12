import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { notifyAdmin } from "@/lib/notify/whatsapp";
import { reportServerError } from "@/lib/monitoring";
import { fulfillOrder } from "@/lib/orders/fulfillment";
import { startRefundForOrder } from "@/lib/orders/refund";
import {
  flagOrderForReview,
  updateOrderMeta,
} from "@/lib/orders/transitions";
import { getSiteSettings } from "@/lib/site-settings";
import { getAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);

  return a.length === b.length && timingSafeEqual(a, b);
}

function authorizeCron(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "CRON_SECRET belum diisi. Endpoint cron diizinkan di development.",
      );
      return null;
    }

    return json(
      { error: "Cron belum dikonfigurasi.", code: "NOT_CONFIGURED" },
      503,
    );
  }

  const header = request.headers.get("authorization") ?? "";

  if (!safeEqual(header, `Bearer ${secret}`)) {
    return json({ error: "Tidak diizinkan.", code: "UNAUTHORIZED" }, 401);
  }

  return null;
}

async function runReconcile() {
  const admin = getAdminClient();
  const settings = await getSiteSettings();
  const now = Date.now();

  const summary = {
    expired: 0,
    recovered: 0,
    checked: 0,
    flagged: 0,
    refundRetried: 0,
  };

  // 1. Order yang tidak dibayar sampai batas waktu.
  const { data: expiredRows, error: expireError } = await admin
    .from("orders")
    .update({ status: "EXPIRED" })
    .eq("status", "AWAITING_PAYMENT")
    .lt("expires_at", new Date(now).toISOString())
    .select("id");

  if (expireError) throw expireError;
  summary.expired = expiredRows?.length ?? 0;

  // 2. Order PAID yang terlewat proses fulfillment (mis. webhook sempat gagal).
  const { data: recoverRows, error: recoverError } = await admin
    .from("orders")
    .select("id")
    .eq("status", "PAID")
    .eq("needs_review", false)
    .is("supplier_ref", null)
    .lt("created_at", new Date(now - 30_000).toISOString())
    .limit(10);

  if (recoverError) throw recoverError;

  for (const row of recoverRows ?? []) {
    const outcome = await fulfillOrder(row.id);
    if (outcome !== "skipped" && outcome !== "missing") summary.recovered += 1;
  }

  // 3. Cek ulang order PROCESSING yang menunggu supplier.
  const { data: processingRows, error: processingError } = await admin
    .from("orders")
    .select("id")
    .eq("status", "PROCESSING")
    .in("supplier_status", ["pending", "error", "dispatched", "dispatching"])
    .lt("updated_at", new Date(now - 2 * 60_000).toISOString())
    .limit(20);

  if (processingError) throw processingError;

  for (const row of processingRows ?? []) {
    await fulfillOrder(row.id);
    summary.checked += 1;
  }

  // 4. Supplier pending terlalu lama: tandai untuk tinjauan admin,
  //    JANGAN refund otomatis (item mungkin tetap masuk).
  const staleCutoff = new Date(
    now - settings.supplierPendingMinutes * 60_000,
  ).toISOString();

  const { data: staleRows, error: staleError } = await admin
    .from("orders")
    .select("id, order_code")
    .eq("status", "PROCESSING")
    .eq("supplier_status", "pending")
    .eq("needs_review", false)
    .lt("updated_at", staleCutoff)
    .limit(20);

  if (staleError) throw staleError;

  for (const row of staleRows ?? []) {
    await flagOrderForReview(row.id, "SUPPLIER_PENDING_TIMEOUT");
    await updateOrderMeta({
      orderId: row.id,
      statuses: ["PROCESSING"],
      patch: { supplier_status: "timeout" },
    });
    summary.flagged += 1;
    await notifyAdmin(
      `Order ${row.order_code} pending supplier lebih dari ${settings.supplierPendingMinutes} menit. Perlu dicek manual.`,
    );
  }

  // 5. Ulangi refund yang masih pending (refund_key Midtrans tetap sama).
  const { data: refundRows, error: refundError } = await admin
    .from("orders")
    .select("id")
    .eq("status", "REFUND_PENDING")
    .lt("updated_at", new Date(now - 10 * 60_000).toISOString())
    .limit(10);

  if (refundError) throw refundError;

  for (const row of refundRows ?? []) {
    const result = await startRefundForOrder(row.id);
    if (result.outcome === "refunded") summary.refundRetried += 1;
  }

  return summary;
}

async function handle(request: Request) {
  const unauthorized = authorizeCron(request);
  if (unauthorized) return unauthorized;

  try {
    const summary = await runReconcile();
    return json({ ok: true, ...summary }, 200);
  } catch (error) {
    reportServerError("Cron rekonsiliasi gagal.", error);
    return json({ error: "Rekonsiliasi gagal.", code: "INTERNAL_ERROR" }, 500);
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
