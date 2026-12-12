import "server-only";

import { getMidtransAuthorization, getMidtransConfig, isMidtransConfigured } from "@/lib/midtrans/config";
import { getAdminClient } from "@/lib/supabase/admin";
import { getOrderById } from "@/lib/orders/get";
import { transitionOrder, updateOrderMeta } from "@/lib/orders/transitions";
import type { OrderRecord } from "@/lib/orders/types";
import { notifyAdmin, notifyRefundStatus } from "@/lib/notify/whatsapp";

interface RefundRow {
  id: string;
  status: string;
  created_at: string;
}

interface PaymentRow {
  id: string;
  paid_at: string | null;
  method: string | null;
}

interface MidtransRefundResponse {
  status_code?: string;
  status_message?: string;
  refund_chargeback_id?: string;
}

async function latestRefund(orderId: string): Promise<RefundRow | null> {
  const { data, error } = await getAdminClient()
    .from("refunds")
    .select("id, status, created_at")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return (data as RefundRow | null) ?? null;
}

async function latestPayment(orderId: string): Promise<PaymentRow | null> {
  const { data, error } = await getAdminClient()
    .from("payments")
    .select("id, paid_at, method")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return (data as PaymentRow | null) ?? null;
}

async function setRefundResult({
  refundId,
  status,
  note,
  orderId,
  to,
  patch,
}: {
  refundId: string;
  status: "processed" | "failed" | "manual_required";
  note: string;
  orderId: string;
  to: "REFUNDED" | "REFUND_MANUAL" | "REFUND_PENDING";
  patch?: Parameters<typeof updateOrderMeta>[0]["patch"];
}) {
  // Transisi order lebih dulu: status order adalah sumber kebenaran untuk
  // mencegah refund kedua bila proses terhenti di tengah jalan.
  const transitioned = await transitionOrder({
    orderId,
    from: "REFUND_PENDING",
    to,
    patch,
  });

  if (!transitioned) return false;

  const { error: refundError } = await getAdminClient()
    .from("refunds")
    .update({ status, note })
    .eq("id", refundId);

  if (refundError) {
    // Refund sudah diproses supplier pembayaran; jangan ulangi hanya karena
    // baris refund gagal diperbarui.
    console.error("Gagal memperbarui baris refund.", refundError);
  }

  return true;
}

async function requestMidtransRefund({
  order,
  payment,
}: {
  order: OrderRecord;
  payment: PaymentRow | null;
}): Promise<"refunded" | "manual" | "retry"> {
  if (!isMidtransConfigured() || !payment?.paid_at) return "manual";

  // TODO(konfirmasi): dukungan refund otomatis Midtrans berbeda per metode
  // pembayaran (QRIS/VA/e-wallet). Uji di sandbox; respons 4xx diperlakukan
  // sebagai REFUND_MANUAL, bukan diulang.
  const { serverKey, apiBaseUrl } = getMidtransConfig();
  const refundKey = `${order.order_code}-R1`;

  try {
    const response = await fetch(
      `${apiBaseUrl}/v2/${encodeURIComponent(order.order_code)}/refund`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: getMidtransAuthorization(serverKey),
        },
        body: JSON.stringify({
          refund_key: refundKey,
          amount: order.total,
          reason: "Top up gagal diproses",
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      },
    );

    const payload = (await response
      .json()
      .catch(() => ({}))) as MidtransRefundResponse;

    const accepted =
      response.ok &&
      (payload.status_code === "200" || payload.status_code === "201");

    if (accepted) return "refunded";

    // 4xx umumnya berarti metode pembayaran tidak mendukung refund otomatis.
    const manual =
      response.status >= 400 && response.status < 500 && response.status !== 429;

    return manual ? "manual" : "retry";
  } catch (error) {
    console.error("Refund Midtrans gagal dihubungi.", error);
    return "retry";
  }
}

/**
 * Mulai (atau lanjutkan) refund untuk order yang gagal.
 * - Transisi FAILED -> REFUND_PENDING hanya sekali.
 * - Refund otomatis memakai `refund_key` tetap agar aman diulang.
 * - Gagal/tidak didukung -> REFUND_MANUAL, tidak pernah refund dua kali.
 */
export async function startRefundForOrder(orderId: string) {
  const loaded = await getOrderById(orderId);
  if (!loaded) return { outcome: "missing" as const };

  let order = loaded;

  if (order.status === "FAILED") {
    const transitioned = await transitionOrder({
      orderId: order.id,
      from: "FAILED",
      to: "REFUND_PENDING",
    });

    if (!transitioned) return { outcome: "skipped" as const };
    order = transitioned;
  } else if (order.status !== "REFUND_PENDING") {
    return { outcome: "skipped" as const };
  }

  const existing = await latestRefund(order.id);
  const firstAttempt = !existing;

  if (existing?.status === "processed" || existing?.status === "manual_required") {
    return { outcome: "skipped" as const };
  }

  if (existing?.status === "pending") {
    const age = Date.now() - new Date(existing.created_at).getTime();
    // Beri jeda agar webhook ganda tidak menembak refund berkali-kali.
    if (age < 5 * 60_000) return { outcome: "pending" as const };
  }

  const payment = await latestPayment(order.id);

  let refundId = existing?.id;

  if (!refundId) {
    const { data, error } = await getAdminClient()
      .from("refunds")
      .insert({
        order_id: order.id,
        payment_id: payment?.id ?? null,
        amount: order.total,
        mode: "auto",
        status: "pending",
        reason: "TOPUP_FAILED",
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        // Proses lain sudah membuat baris refund aktif.
        return { outcome: "pending" as const };
      }
      throw error;
    }

    refundId = (data as { id: string }).id;
  } else {
    const { error } = await getAdminClient()
      .from("refunds")
      .update({ status: "pending", mode: "auto", note: null })
      .eq("id", refundId);

    if (error) throw error;
  }

  const result = await requestMidtransRefund({ order, payment });

  if (result === "refunded") {
    const changed = await setRefundResult({
      refundId,
      status: "processed",
      note: "Refund otomatis Midtrans berhasil.",
      orderId: order.id,
      to: "REFUNDED",
      patch: { needs_review: false, review_reason: null },
    });
    if (changed) {
      await notifyRefundStatus({ ...order, status: "REFUNDED" });
    }
    return { outcome: "refunded" as const };
  }

  if (result === "manual") {
    const changed = await setRefundResult({
      refundId,
      status: "manual_required",
      note: "Metode pembayaran tidak mendukung refund otomatis.",
      orderId: order.id,
      to: "REFUND_MANUAL",
      patch: { needs_review: true, review_reason: "REFUND_MANUAL_REQUIRED" },
    });
    if (changed) {
      await notifyRefundStatus({ ...order, status: "REFUND_MANUAL" });
      await notifyAdmin(
        `Refund manual diperlukan untuk ${order.order_code} sebesar ${order.total}.`,
      );
    }
    return { outcome: "manual" as const };
  }

  // Gagal sementara: biarkan REFUND_PENDING, cron akan mencoba lagi
  // dengan refund_key yang sama.
  // Update ini sekaligus mendorong updated_at agar jeda retry cron dihormati.
  await updateOrderMeta({
    orderId: order.id,
    statuses: ["REFUND_PENDING"],
    patch: { needs_review: false },
  });
  if (firstAttempt) {
    await notifyRefundStatus({ ...order, status: "REFUND_PENDING" });
  }
  return { outcome: "pending" as const };
}
