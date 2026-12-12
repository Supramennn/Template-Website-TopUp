import "server-only";

import type { OrderRecord } from "@/lib/orders/types";
import { getAdminClient } from "@/lib/supabase/admin";

export interface AdminGameField {
  id: string;
  game_id: string;
  key: string;
  label: string;
  type: "text" | "number" | "select";
  required: boolean;
  regex: string | null;
  options: Array<{ label: string; value: string }> | null;
  sort_order: number;
}

export interface AdminGame {
  id: string;
  slug: string;
  name: string;
  publisher: string | null;
  image_url: string | null;
  description: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface AdminProduct {
  id: string;
  game_id: string;
  name: string;
  sku: string;
  supplier_sku: string | null;
  base_price: number;
  margin_type: "percent" | "flat";
  margin_value: number;
  sell_price: number;
  is_active: boolean;
  supplier_active: boolean;
  sort_order: number;
  synced_at: string | null;
}

export interface AdminRefund {
  order_id: string;
  status: string;
  mode: string;
}

export interface AdminOrder extends OrderRecord {
  refunds: AdminRefund[];
}

export async function getAdminGames() {
  const admin = getAdminClient();
  const [{ data: games, error: gamesError }, { data: fields, error: fieldsError }] =
    await Promise.all([
      admin
        .from("games")
        .select("id, slug, name, publisher, image_url, description, is_active, sort_order")
        .order("sort_order")
        .order("name"),
      admin
        .from("game_fields")
        .select("id, game_id, key, label, type, required, regex, options, sort_order")
        .order("sort_order"),
    ]);

  if (gamesError) throw gamesError;
  if (fieldsError) throw fieldsError;

  return {
    games: (games ?? []) as AdminGame[],
    fields: (fields ?? []) as AdminGameField[],
  };
}

export async function getAdminProducts() {
  const admin = getAdminClient();
  const [{ data: products, error: productError }, { data: games, error: gameError }] =
    await Promise.all([
      admin
        .from("products")
        .select("id, game_id, name, sku, supplier_sku, base_price, margin_type, margin_value, sell_price, is_active, supplier_active, sort_order, synced_at")
        .order("game_id")
        .order("sort_order"),
      admin.from("games").select("id, name").order("name"),
    ]);

  if (productError) throw productError;
  if (gameError) throw gameError;

  const gameNames = new Map(
    ((games ?? []) as Array<{ id: string; name: string }>).map((game) => [
      game.id,
      game.name,
    ]),
  );

  return ((products ?? []) as AdminProduct[]).map((product) => ({
    ...product,
    game_name: gameNames.get(product.game_id) ?? "Game tidak ditemukan",
  }));
}

export async function getAdminOrders({
  status,
  code,
  page = 1,
}: {
  status?: string;
  code?: string;
  page?: number;
} = {}) {
  let query = getAdminClient()
    .from("orders")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * 25, page * 25 - 1);

  if (status) query = query.eq("status", status);
  if (code) query = query.ilike("order_code", `%${code}%`);

  const { data: orders, error, count } = await query;
  if (error) throw error;

  const rows = (orders ?? []) as OrderRecord[];
  if (rows.length === 0) {
    return {
      orders: [] as AdminOrder[],
      total: count ?? 0,
      page,
      totalPages: Math.max(1, Math.ceil((count ?? 0) / 25)),
    };
  }

  const { data: refunds, error: refundError } = await getAdminClient()
    .from("refunds")
    .select("order_id, status, mode")
    .in(
      "order_id",
      rows.map((order) => order.id),
    );

  if (refundError) throw refundError;

  return {
    orders: rows.map((order) => ({
      ...order,
      refunds: (refunds ?? []).filter((refund) => refund.order_id === order.id) as AdminRefund[],
    })),
    total: count ?? 0,
    page,
    totalPages: Math.max(1, Math.ceil((count ?? 0) / 25)),
  };
}
