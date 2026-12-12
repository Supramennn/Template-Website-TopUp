import { NextResponse } from "next/server";
import { z } from "zod";

import {
  getMidtransOrderEffect,
  parseMidtransAmount,
} from "@/lib/midtrans/mapping";
import { isMidtransSignatureValid } from "@/lib/midtrans/signature";
import { fetchMidtransStatus } from "@/lib/midtrans/status";
import { getOrderByCode } from "@/lib/orders/get";
import { fulfillOrder } from "@/lib/orders/fulfillment";
import {
  flagOrderForReview,
  transitionOrder,
  updateOrderMeta,
} from "@/lib/orders/transitions";
import { reportServerError } from "@/lib/monitoring";
import { recordMidtransStatus } from "@/lib/payments/record";
import { notifyAdmin } from "@/lib/notify/whatsapp";
import {
  markWebhookProcessed,
  recordWebhookEvent,
} from "@/lib/webhooks/record";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 100_000;

const notificationSchema = z
  .object({
    order_id: z.string().min(1).max(50),
    status_code: z.string().min(1).max(10),
    gross_amount: z.union([z.string(), z.number()]),
    signature_key: z.string().min(1).max(256),
    transaction_status: z.string().min(1).max(40),
    fraud_status: z.string().max(40).optional(),
    transaction_id: z.string().max(100).optional(),
    payment_type: z.string().max(40).optional(),
    transaction_time: z.string().max(40).optional(),
    settlement_time: z.string().max(40).optional(),
    status_message: z.string().max(200).optional(),
  })
  .passthrough();

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;

  if (!serverKey) {
    console.error("MIDTRANS_SERVER_KEY belum diisi; webhook tidak diproses.");
    return json(
      { error: "Webhook pembayaran belum dikonfigurasi.", code: "NOT_CONFIGURED" },
      503,
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json({ error: "Body terlalu besar.", code: "PAYLOAD_TOO_LARGE" }, 413);
  }

  const rawBody = await request.text();

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return json({ error: "Body terlalu besar.", code: "PAYLOAD_TOO_LARGE" }, 413);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json(
      { error: "Body notifikasi tidak valid.", code: "INVALID_JSON" },
      400,
    );
  }

  const parsed = notificationSchema.safeParse(payload);
  if (!parsed.success) {
    return json(
      { error: "Notifikasi tidak lengkap.", code: "VALIDATION_ERROR" },
      400,
    );
  }

  const notification = parsed.data;
  const grossAmount =
    typeof notification.gross_amount === "number"
      ? String(notification.gross_amount)
      : notification.gross_amount;

  const signatureValid = isMidtransSignatureValid({
    orderId: notification.order_id,
    statusCode: notification.status_code,
    grossAmount,
    signatureKey: notification.signature_key,
    serverKey,
  });

  const eventKey = [
    "midtrans",
    notification.order_id,
    notification.status_code,
    notification.transaction_status,
    notification.transaction_id ?? notification.transaction_time ?? "-",
  ].join(":");

  let recorded = true;
  try {
    await recordWebhookEvent({
      source: "midtrans",
      eventKey,
      payload: notification,
      signatureValid,
    });
  } catch (error) {
    reportServerError("Gagal mencatat webhook Midtrans.", error, {
      orderCode: notification.order_id,
    });
    recorded = false;
  }

  if (!signatureValid) {
    console.warn("Webhook Midtrans dengan signature tidak valid ditolak.", {
      orderId: notification.order_id,
    });
    return json({ error: "Signature tidak valid.", code: "INVALID_SIGNATURE" }, 401);
  }

  if (!recorded) {
    // Tanpa catatan webhook, retry Midtrans akan mencoba lagi.
    return json({ error: "Gagal mencatat notifikasi.", code: "STORAGE_ERROR" }, 500);
  }

  try {
    // Konfirmasi ulang ke API Midtrans; jangan percaya isi webhook saja.
    const status = await fetchMidtransStatus(notification.order_id);

    const order = await getOrderByCode(notification.order_id);

    if (!order) {
      console.error("Webhook Midtrans untuk order yang tidak dikenal.", {
        orderId: notification.order_id,
      });
      await markWebhookProcessed(eventKey);
      return json({ received: true }, 200);
    }

    if (status.order_id && status.order_id !== order.order_code) {
      console.error("Order ID status Midtrans tidak cocok.", {
        orderCode: order.order_code,
        statusOrderId: status.order_id,
      });
      await flagOrderForReview(order.id, "MIDTRANS_ORDER_MISMATCH");
      await markWebhookProcessed(eventKey);
      return json({ received: true }, 200);
    }

    const confirmedAmount = parseMidtransAmount(status.gross_amount);

    if (confirmedAmount === null || confirmedAmount !== order.total) {
      console.error("Nominal webhook Midtrans tidak cocok dengan order.", {
        orderCode: order.order_code,
        expected: order.total,
        confirmed: status.gross_amount,
      });
      await flagOrderForReview(order.id, "NOMINAL_MISMATCH");
      await notifyAdmin(
        `Nominal Midtrans tidak cocok untuk ${order.order_code}. Order tidak diproses.`,
      );
      await markWebhookProcessed(eventKey);
      return json({ received: true }, 200);
    }

    await recordMidtransStatus({
      order,
      status,
      notification,
    });

    const effect = getMidtransOrderEffect({
      transactionStatus: status.transaction_status,
      fraudStatus: status.fraud_status,
    });

    if (effect === "paid") {
      const expiredByTime = new Date(order.expires_at).getTime() <= Date.now();
      // Capture berstatus challenge yang kemudian disetujui Midtrans harus bisa
      // lanjut otomatis; review fraud sudah selesai pada notifikasi ini.
      const wasFraudReview =
        order.needs_review &&
        (order.review_reason ?? "").startsWith("MIDTRANS_REVIEW_");
      const transitioned = await transitionOrder({
        orderId: order.id,
        from: "AWAITING_PAYMENT",
        to: "PAID",
      });

      if (transitioned) {
        if (expiredByTime) {
          // Dana sudah masuk setelah batas waktu. Jangan kirim item otomatis;
          // admin memutuskan kirim atau refund.
          console.error("Pembayaran diterima setelah batas waktu order.", {
            orderCode: order.order_code,
          });
          await flagOrderForReview(transitioned.id, "PAYMENT_AFTER_EXPIRY");
          await notifyAdmin(
            `Pembayaran ${order.order_code} masuk setelah batas waktu. Perlu keputusan admin (kirim atau refund).`,
          );
        } else {
          if (wasFraudReview) {
            await updateOrderMeta({
              orderId: order.id,
              statuses: ["PAID"],
              patch: { needs_review: false, review_reason: null },
            });
          }
          // Fulfillment dijalankan sinkron agar status cepat terlihat. Jika adapter
          // supplier lambat, pindahkan ke queue — TODO(fase hardening).
          await fulfillOrder(transitioned.id);
        }
      } else if (order.status === "EXPIRED") {
        console.error(
          "Pembayaran masuk setelah order kedaluwarsa.",
          { orderCode: order.order_code },
        );
        await flagOrderForReview(order.id, "PAYMENT_AFTER_EXPIRY");
        await notifyAdmin(
          `Pembayaran masuk setelah ${order.order_code} kedaluwarsa. Perlu refund manual atau tinjauan admin.`,
        );
      } else if (order.status === "PAID" || order.status === "PROCESSING") {
        // Webhook ganda/lanjutan: pastikan fulfillment tetap berjalan.
        await fulfillOrder(order.id);
      }
    } else if (effect === "expired") {
      if (order.status === "AWAITING_PAYMENT") {
        await transitionOrder({
          orderId: order.id,
          from: "AWAITING_PAYMENT",
          to: "EXPIRED",
        });
      } else if (order.status !== "EXPIRED") {
        console.warn("Status expire Midtrans diabaikan untuk order non-pending.", {
          orderCode: order.order_code,
          status: order.status,
        });
      }
    } else if (effect === "review") {
      console.warn("Transaksi Midtrans perlu ditinjau.", {
        orderCode: order.order_code,
        transactionStatus: status.transaction_status,
        fraudStatus: status.fraud_status,
      });
      await flagOrderForReview(
        order.id,
        `MIDTRANS_REVIEW_${status.transaction_status}`.toUpperCase(),
      );
      await notifyAdmin(
        `Transaksi ${order.order_code} perlu ditinjau (${status.transaction_status}).`,
      );
    }

    await markWebhookProcessed(eventKey);
    return json({ received: true }, 200);
  } catch (error) {
    reportServerError("Gagal memproses webhook Midtrans.", error, {
      orderCode: notification.order_id,
    });
    // Biarkan Midtrans mengirim ulang; transisi status bersifat idempoten.
    return json(
      { error: "Notifikasi belum selesai diproses.", code: "PROCESSING_ERROR" },
      500,
    );
  }
}
