import "server-only";

import { getAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { OrderRecord } from "@/lib/orders/types";

export async function getOrderByCode(
  orderCode: string,
): Promise<OrderRecord | null> {
  if (!isSupabaseConfigured()) return null;
  if (!orderCode || orderCode.length > 50) return null;

  try {
    const { data, error } = await getAdminClient()
      .from("orders")
      .select("*")
      .eq("order_code", orderCode)
      .maybeSingle();

    if (error) throw error;
    return (data as OrderRecord | null) ?? null;
  } catch (error) {
    console.error("Gagal membaca order.", error);
    return null;
  }
}
