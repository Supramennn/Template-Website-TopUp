import "server-only";

import { isMidtransConfigured } from "@/lib/midtrans/config";
import { createSnapTransaction } from "@/lib/midtrans/snap";
import { OrderError } from "@/lib/orders/errors";
import { getOrderByCode } from "@/lib/orders/get";
import { transitionOrder } from "@/lib/orders/transitions";
import type { OrderRecord } from "@/lib/orders/types";

import { getReusableSnapToken, saveSnapToken } from "./record";

export interface SnapPayment {
  token: string;
  redirectUrl: string;
}

export async function startSnapPayment(
  orderCode: string,
): Promise<{ order: OrderRecord } & SnapPayment> {
  if (!isMidtransConfigured()) {
    throw new OrderError("Pembayaran belum dikonfigurasi.", {
      status: 503,
      code: "PAYMENT_NOT_CONFIGURED",
    });
  }

  const order = await getOrderByCode(orderCode);

  if (!order) {
    throw new OrderError("Pesanan tidak ditemukan.", {
      status: 404,
      code: "ORDER_NOT_FOUND",
    });
  }

  if (order.status !== "AWAITING_PAYMENT") {
    throw new OrderError("Pesanan ini sudah tidak menunggu pembayaran.", {
      status: 409,
      code: "ORDER_NOT_PAYABLE",
    });
  }

  if (new Date(order.expires_at).getTime() <= Date.now()) {
    await transitionOrder({
      orderId: order.id,
      from: "AWAITING_PAYMENT",
      to: "EXPIRED",
    });

    throw new OrderError("Batas waktu pembayaran sudah lewat.", {
      status: 409,
      code: "ORDER_EXPIRED",
    });
  }

  const reusable = await getReusableSnapToken(order.order_code);
  if (reusable) {
    return {
      order,
      token: reusable.token,
      redirectUrl: reusable.redirectUrl,
    };
  }

  let snap;

  try {
    snap = await createSnapTransaction({
      orderCode: order.order_code,
      total: order.total,
      expiresAt: order.expires_at,
      itemName: `${order.product_snapshot.gameName} - ${order.product_snapshot.productName}`,
      productId: order.product_id,
      contactPhone: order.contact_phone,
      contactEmail: order.contact_email,
    });
  } catch {
    throw new OrderError(
      "Pembayaran belum dapat dimulai. Silakan coba lagi beberapa saat lagi.",
      { status: 502, code: "PAYMENT_GATEWAY_ERROR" },
    );
  }

  await saveSnapToken(order, snap);

  return { order, token: snap.token, redirectUrl: snap.redirectUrl };
}
