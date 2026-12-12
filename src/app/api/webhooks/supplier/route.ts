import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { reconcileSupplierOrder } from "@/lib/orders/fulfillment";
import { reportServerError } from "@/lib/monitoring";
import { getSupplierAdapter, SupplierConfigError } from "@/lib/supplier";
import {
  markWebhookProcessed,
  recordWebhookEvent,
} from "@/lib/webhooks/record";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 100_000;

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

/**
 * Callback supplier. Autentikasi MVP memakai shared secret
 * `SUPPLIER_CALLBACK_SECRET`; tiap supplier bisa menambahkan signature/IP check
 * di adapter masing-masing.
 *
 * TODO(konfirmasi): ganti ke signature resmi supplier setelah vendor dipilih.
 */
export async function POST(request: Request) {
  const secret = process.env.SUPPLIER_CALLBACK_SECRET;

  if (!secret) {
    console.error("SUPPLIER_CALLBACK_SECRET belum diisi.");
    return json(
      { error: "Callback supplier belum dikonfigurasi.", code: "NOT_CONFIGURED" },
      503,
    );
  }

  const received = request.headers.get("x-callback-secret");

  if (!received || !safeEqual(received, secret)) {
    return json({ error: "Secret callback tidak valid.", code: "UNAUTHORIZED" }, 401);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json({ error: "Body terlalu besar.", code: "PAYLOAD_TOO_LARGE" }, 413);
  }

  const rawBody = await request.text();

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return json({ error: "Body terlalu besar.", code: "PAYLOAD_TOO_LARGE" }, 413);
  }

  let adapter;

  try {
    adapter = getSupplierAdapter();
  } catch (error) {
    if (error instanceof SupplierConfigError) {
      console.error(error.message);
      return json(
        { error: "Adapter supplier belum siap.", code: "NOT_CONFIGURED" },
        503,
      );
    }
    throw error;
  }

  let callback;

  try {
    callback = await adapter.parseCallback(
      new Request(request.url, {
        method: "POST",
        headers: request.headers,
        body: rawBody,
      }),
    );
  } catch (error) {
    reportServerError("Gagal membaca callback supplier.", error, {
      adapter: adapter.name,
    });
    return json(
      { error: "Payload callback tidak dapat diproses.", code: "INVALID_CALLBACK" },
      400,
    );
  }

  if (!callback || !callback.refId) {
    return json(
      { error: "Payload callback tidak dikenali.", code: "INVALID_CALLBACK" },
      400,
    );
  }

  const eventKey = [
    "supplier",
    adapter.name,
    callback.refId,
    callback.result.status,
    callback.result.status === "success"
      ? callback.result.supplierSn ?? "-"
      : "-",
  ].join(":");

  try {
    await recordWebhookEvent({
      source: "supplier",
      eventKey,
      payload: { adapter: adapter.name, refId: callback.refId, result: callback.result },
      signatureValid: true,
    });
  } catch (error) {
    reportServerError("Gagal mencatat callback supplier.", error, {
      refId: callback.refId,
    });
    return json({ error: "Gagal mencatat callback.", code: "STORAGE_ERROR" }, 500);
  }

  try {
    // Jangan percaya status di callback; konfirmasi ulang ke API supplier.
    const outcome = await reconcileSupplierOrder(callback.refId, {
      forceCheck: true,
    });

    await markWebhookProcessed(eventKey);

    return json({ received: true, outcome }, 200);
  } catch (error) {
    reportServerError("Gagal memproses callback supplier.", error, {
      refId: callback.refId,
    });
    return json(
      { error: "Callback belum selesai diproses.", code: "PROCESSING_ERROR" },
      500,
    );
  }
}
