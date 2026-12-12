import "server-only";

import { notifyOrderSuccess } from "@/lib/notify/whatsapp";
import {
  getSupplierAdapter,
  SupplierConfigError,
  type SupplierAdapter,
  type SupplierOrderResult,
} from "@/lib/supplier";

import { getOrderById, getOrderBySupplierRef } from "./get";
import { startRefundForOrder } from "./refund";
import {
  flagOrderForReview,
  transitionOrder,
  updateOrderMeta,
} from "./transitions";
import type { OrderRecord } from "./types";

export type FulfillmentOutcome =
  | "skipped"
  | "success"
  | "pending"
  | "failed"
  | "review"
  | "missing";

function supplierSku(order: OrderRecord) {
  return order.product_snapshot.supplierSku ?? order.product_snapshot.sku;
}

async function applySupplierResult(
  order: OrderRecord,
  result: SupplierOrderResult,
): Promise<FulfillmentOutcome> {
  if (result.status === "success") {
    const done = await transitionOrder({
      orderId: order.id,
      from: "PROCESSING",
      to: "SUCCESS",
      patch: {
        supplier_status: "success",
        supplier_sn: result.supplierSn ?? null,
        needs_review: false,
        review_reason: null,
      },
    });

    if (done) {
      await notifyOrderSuccess(done);
    }

    return done ? "success" : "skipped";
  }

  if (result.status === "pending") {
    if (order.supplier_status !== "pending") {
      await updateOrderMeta({
        orderId: order.id,
        statuses: ["PROCESSING"],
        patch: { supplier_status: "pending" },
      });
    }
    return "pending";
  }

  const failed = await transitionOrder({
    orderId: order.id,
    from: "PROCESSING",
    to: "FAILED",
    patch: { supplier_status: "failed" },
  });

  if (!failed) return "skipped";

  await startRefundForOrder(failed.id);

  return "failed";
}

async function dispatchToSupplier(
  order: OrderRecord,
  adapter: SupplierAdapter,
): Promise<FulfillmentOutcome> {
  try {
    const result = await adapter.createOrder({
      refId: order.supplier_ref ?? order.order_code,
      sku: supplierSku(order),
      target: order.target_data,
    });

    return applySupplierResult(order, result);
  } catch (error) {
    console.error("Gagal mengirim order ke supplier.", {
      orderCode: order.order_code,
      adapter: adapter.name,
      error,
    });

    // Hasil pengiriman tidak pasti: jangan refund otomatis, minta admin cek.
    await updateOrderMeta({
      orderId: order.id,
      statuses: ["PROCESSING"],
      patch: {
        supplier_status: "error",
        needs_review: true,
        review_reason: "SUPPLIER_DISPATCH_ERROR",
      },
    });

    return "review";
  }
}

async function checkWithSupplier(
  order: OrderRecord,
  adapter: SupplierAdapter,
): Promise<FulfillmentOutcome> {
  try {
    const result = await adapter.checkStatus(
      order.supplier_ref ?? order.order_code,
    );

    return applySupplierResult(order, result);
  } catch (error) {
    console.error("Gagal mengecek status supplier.", {
      orderCode: order.order_code,
      adapter: adapter.name,
      error,
    });

    await updateOrderMeta({
      orderId: order.id,
      statuses: ["PROCESSING"],
      patch: {
        supplier_status: "error",
        needs_review: true,
        review_reason: "SUPPLIER_STATUS_ERROR",
      },
    });

    return "review";
  }
}

/**
 * Kirim order yang sudah dibayar ke supplier. Aman dipanggil berulang:
 * - Klaim PAID -> PROCESSING memakai update bersyarat.
 * - `supplier_ref` unik = order_code.
 * - Status supplier dicek dulu bila pengiriman sebelumnya belum jelas.
 */
export async function fulfillOrder(
  orderId: string,
  options?: { forceCheck?: boolean },
): Promise<FulfillmentOutcome> {
  let order = await getOrderById(orderId);

  if (!order) return "missing";
  if (order.status !== "PAID" && order.status !== "PROCESSING") {
    return "skipped";
  }

  // Admin dapat meminta cek status supplier secara eksplisit, tetapi bukan
  // mengirim ulang order PROCESSING dengan referensi baru.
  if (
    order.needs_review &&
    !(options?.forceCheck && order.status === "PROCESSING")
  ) {
    return "review";
  }

  let adapter: SupplierAdapter;

  try {
    adapter = getSupplierAdapter();
  } catch (error) {
    if (error instanceof SupplierConfigError) {
      console.error(error.message);
      await flagOrderForReview(order.id, "SUPPLIER_NOT_CONFIGURED");
      return "review";
    }
    throw error;
  }

  let justClaimed = false;

  if (!order.supplier_ref) {
    const claimed = await transitionOrder({
      orderId: order.id,
      from: "PAID",
      to: "PROCESSING",
      patch: {
        supplier_ref: order.order_code,
        supplier_status: "dispatching",
      },
    });

    if (!claimed) return "skipped";

    order = claimed;
    justClaimed = true;
  }

  if (!justClaimed) {
    if (
      order.supplier_status === "success" ||
      order.supplier_status === "failed" ||
      order.supplier_status === "timeout"
    ) {
      return "skipped";
    }

    if (options?.forceCheck && order.status === "PROCESSING") {
      return checkWithSupplier(order, adapter);
    }

    if (
      order.supplier_status === "pending" ||
      order.supplier_status === "error" ||
      order.supplier_status === "dispatched" ||
      order.supplier_status === null
    ) {
      return checkWithSupplier(order, adapter);
    }

    // 'dispatching' segar kemungkinan sedang dikirim proses lain.
    const age = Date.now() - new Date(order.updated_at).getTime();
    if (age < 60_000) return "skipped";

    return checkWithSupplier(order, adapter);
  }

  return dispatchToSupplier(order, adapter);
}

export async function reconcileSupplierOrder(
  refId: string,
  options?: { forceCheck?: boolean },
) {
  const order = await getOrderBySupplierRef(refId);

  if (!order) return "missing" as FulfillmentOutcome;

  return fulfillOrder(order.id, options);
}
