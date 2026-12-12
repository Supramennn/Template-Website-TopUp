import "server-only";

import { getAdminClient } from "@/lib/supabase/admin";
import type { MidtransTransactionStatus } from "@/lib/midtrans/status";
import { isPaidMidtransStatus } from "@/lib/midtrans/mapping";
import type { OrderRecord } from "@/lib/orders/types";

interface SnapTokenRaw {
  snap?: {
    token?: string;
    redirectUrl?: string;
    createdAt?: string;
  };
}

export interface StoredSnapToken {
  token: string;
  redirectUrl: string;
}

const SNAP_TOKEN_MAX_AGE_MS = 15 * 60_000;

export async function getReusableSnapToken(
  orderCode: string,
): Promise<StoredSnapToken | null> {
  const { data, error } = await getAdminClient()
    .from("payments")
    .select("raw, status")
    .eq("gateway_order_id", orderCode)
    .maybeSingle();

  if (error) throw error;
  if (!data || data.status !== "pending") return null;

  const snap = (data.raw as SnapTokenRaw | null)?.snap;
  if (!snap?.token || !snap.redirectUrl || !snap.createdAt) return null;

  const age = Date.now() - new Date(snap.createdAt).getTime();
  if (!Number.isFinite(age) || age < 0 || age > SNAP_TOKEN_MAX_AGE_MS) {
    return null;
  }

  return { token: snap.token, redirectUrl: snap.redirectUrl };
}

export async function saveSnapToken(
  order: OrderRecord,
  snap: { token: string; redirectUrl: string },
) {
  const admin = getAdminClient();

  const { data: existing, error: findError } = await admin
    .from("payments")
    .select("id, raw")
    .eq("gateway_order_id", order.order_code)
    .maybeSingle();

  if (findError) throw findError;

  const raw: SnapTokenRaw = {
    ...((existing?.raw as SnapTokenRaw | null) ?? {}),
    snap: {
      token: snap.token,
      redirectUrl: snap.redirectUrl,
      createdAt: new Date().toISOString(),
    },
  };

  if (existing) {
    const { error } = await admin
      .from("payments")
      .update({ raw })
      .eq("id", existing.id);

    if (error) throw error;
    return;
  }

  const { error } = await admin.from("payments").insert({
    order_id: order.id,
    provider: "midtrans",
    gateway_order_id: order.order_code,
    gross_amount: order.total,
    status: "pending",
    raw,
  });

  if (error) throw error;
}

/**
 * Simpan status terbaru dari API Midtrans ke tabel payments.
 * `raw` menyimpan payload webhook + status resmi untuk audit.
 */
export async function recordMidtransStatus({
  order,
  status,
  notification,
}: {
  order: OrderRecord;
  status: MidtransTransactionStatus;
  notification?: unknown;
}) {
  const admin = getAdminClient();
  const isPaid = isPaidMidtransStatus({
    transactionStatus: status.transaction_status,
    fraudStatus: status.fraud_status,
  });

  const { data: existing, error: findError } = await admin
    .from("payments")
    .select("id, paid_at")
    .eq("gateway_order_id", order.order_code)
    .maybeSingle();

  if (findError) throw findError;

  if (existing) {
    const { error } = await admin
      .from("payments")
      .update({
        method: status.payment_type ?? null,
        status: status.transaction_status,
        raw: { notification: notification ?? null, status },
        ...(isPaid
          ? { paid_at: existing.paid_at ?? new Date().toISOString() }
          : {}),
      })
      .eq("id", existing.id);

    if (error) throw error;
    return;
  }

  const { error } = await admin.from("payments").insert({
    order_id: order.id,
    provider: "midtrans",
    gateway_order_id: order.order_code,
    method: status.payment_type ?? null,
    gross_amount: Number.parseInt(String(status.gross_amount), 10) || order.total,
    status: status.transaction_status,
    raw: { notification: notification ?? null, status },
    ...(isPaid ? { paid_at: new Date().toISOString() } : {}),
  });

  if (error) throw error;
}
