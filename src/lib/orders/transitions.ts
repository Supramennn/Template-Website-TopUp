import "server-only";

import { getAdminClient } from "@/lib/supabase/admin";

import type { OrderRecord, OrderStatus } from "./types";

type OrderPatch = Partial<
  Pick<
    OrderRecord,
    | "supplier_ref"
    | "supplier_status"
    | "supplier_sn"
    | "needs_review"
    | "review_reason"
  >
>;

/**
 * Transisi status atomik: update hanya berhasil jika status saat ini masih
 * salah satu dari `from`. Dua webhook bersamaan tidak bisa memproses dua kali.
 */
export async function transitionOrder({
  orderId,
  from,
  to,
  patch,
}: {
  orderId: string;
  from: OrderStatus | OrderStatus[];
  to: OrderStatus;
  patch?: OrderPatch;
}): Promise<OrderRecord | null> {
  const fromStatuses = Array.isArray(from) ? from : [from];

  const { data, error } = await getAdminClient()
    .from("orders")
    .update({ status: to, ...patch })
    .eq("id", orderId)
    .in("status", fromStatuses)
    .select("*")
    .maybeSingle();

  if (error) throw error;
  return (data as OrderRecord | null) ?? null;
}

/**
 * Tandai order perlu ditinjau admin. Tidak mengubah status, tidak memicu refund
 * otomatis, dan tidak menimpa alasan review yang sudah ada.
 */
export async function flagOrderForReview(orderId: string, reason: string) {
  const { error } = await getAdminClient()
    .from("orders")
    .update({ needs_review: true, review_reason: reason })
    .eq("id", orderId)
    .eq("needs_review", false);

  if (error) throw error;
}

/**
 * Update atribut order tanpa mengubah status, dengan syarat status tertentu.
 */
export async function updateOrderMeta({
  orderId,
  statuses,
  patch,
}: {
  orderId: string;
  statuses: OrderStatus[];
  patch: OrderPatch;
}): Promise<boolean> {
  const { data, error } = await getAdminClient()
    .from("orders")
    .update(patch)
    .eq("id", orderId)
    .in("status", statuses)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}
