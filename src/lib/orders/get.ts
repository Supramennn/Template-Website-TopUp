import "server-only";

import { getAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { OrderRecord } from "@/lib/orders/types";

async function findOrder(
  column: "order_code" | "id" | "supplier_ref",
  value: string,
): Promise<OrderRecord | null> {
  if (!isSupabaseConfigured()) return null;
  if (!value || value.length > 100) return null;

  try {
    const { data, error } = await getAdminClient()
      .from("orders")
      .select("*")
      .eq(column, value)
      .maybeSingle();

    if (error) throw error;
    return (data as OrderRecord | null) ?? null;
  } catch (error) {
    console.error("Gagal membaca order.", error);
    return null;
  }
}

export function getOrderByCode(orderCode: string) {
  return findOrder("order_code", orderCode);
}

export function getOrderById(orderId: string) {
  return findOrder("id", orderId);
}

export function getOrderBySupplierRef(refId: string) {
  return findOrder("supplier_ref", refId);
}
