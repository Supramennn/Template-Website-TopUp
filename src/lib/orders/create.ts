import "server-only";

import { getSiteSettings } from "@/lib/site-settings";
import { computeTotals } from "@/lib/pricing";
import { getAdminClient } from "@/lib/supabase/admin";
import { parseGameFieldOptions, type GameField } from "@/lib/game-fields";
import { notifyOrderCreated } from "@/lib/notify/whatsapp";
import type { CheckoutInput } from "@/lib/validation/checkout";
import {
  InvalidFieldConfigurationError,
  validateTargetData,
} from "@/lib/validation/target";
import type { OrderStatus, OrderRecord, ProductSnapshot } from "./types";
import { OrderError } from "./errors";
import { createOrderCode } from "./code";

interface ProductRow {
  id: string;
  game_id: string;
  name: string;
  sku: string;
  supplier_sku: string | null;
  base_price: number;
  sell_price: number;
  is_active: boolean;
  supplier_active: boolean;
  game:
    | {
        id: string;
        slug: string;
        name: string;
        is_active: boolean;
      }
    | {
        id: string;
        slug: string;
        name: string;
        is_active: boolean;
      }[];
}

interface GameFieldRow {
  id: string;
  game_id: string;
  key: string;
  label: string;
  type: string;
  required: boolean;
  regex: string | null;
  options: unknown;
  sort_order: number;
}

interface ExistingOrder {
  order_code: string;
  status: OrderStatus;
}

export interface CreatedOrderResult {
  orderCode: string;
  status: OrderStatus;
  existing: boolean;
}

async function findOrderByIdempotencyKey(
  key: string,
): Promise<ExistingOrder | null> {
  const { data, error } = await getAdminClient()
    .from("orders")
    .select("order_code, status")
    .eq("idempotency_key", key)
    .maybeSingle();

  if (error) throw error;
  return (data as ExistingOrder | null) ?? null;
}

function firstGame(
  game: ProductRow["game"],
) {
  return Array.isArray(game) ? game[0] : game;
}

export async function createGuestOrder(
  input: CheckoutInput,
): Promise<CreatedOrderResult> {
  const admin = getAdminClient();

  const existing = await findOrderByIdempotencyKey(input.idempotencyKey);
  if (existing) {
    return {
      orderCode: existing.order_code,
      status: existing.status,
      existing: true,
    };
  }

  const { data: productData, error: productError } = await admin
    .from("products")
    .select(
      "id, game_id, name, sku, supplier_sku, base_price, sell_price, is_active, supplier_active, game:games!inner(id, slug, name, is_active)",
    )
    .eq("id", input.productId)
    .maybeSingle();

  if (productError) throw productError;
  if (!productData) {
    throw new OrderError("Produk tidak ditemukan.", {
      status: 404,
      code: "PRODUCT_NOT_FOUND",
    });
  }

  const product = productData as unknown as ProductRow;
  const game = firstGame(product.game);

  if (!game || !game.is_active) {
    throw new OrderError("Game sedang tidak tersedia.", {
      status: 409,
      code: "GAME_INACTIVE",
    });
  }

  if (!product.is_active) {
    throw new OrderError("Nominal ini sedang tidak tersedia.", {
      status: 409,
      code: "PRODUCT_INACTIVE",
    });
  }

  if (!product.supplier_active) {
    throw new OrderError("Supplier belum menyediakan nominal ini.", {
      status: 409,
      code: "SUPPLIER_PRODUCT_UNAVAILABLE",
    });
  }

  if (
    !Number.isInteger(product.sell_price) ||
    !Number.isInteger(product.base_price) ||
    product.sell_price < product.base_price
  ) {
    console.error(
      `Harga produk ${product.id} tidak valid di database.`,
      { basePrice: product.base_price, sellPrice: product.sell_price },
    );
    throw new OrderError("Produk belum dapat dibeli saat ini.", {
      status: 500,
      code: "INVALID_PRICE",
    });
  }

  const { data: fieldData, error: fieldError } = await admin
    .from("game_fields")
    .select("id, game_id, key, label, type, required, regex, options, sort_order")
    .eq("game_id", product.game_id)
    .order("sort_order", { ascending: true });

  if (fieldError) throw fieldError;

  const fields: GameField[] = ((fieldData ?? []) as GameFieldRow[]).map(
    (field) => ({
      id: field.id,
      game_id: field.game_id,
      key: field.key,
      label: field.label,
      type:
        field.type === "number" || field.type === "select"
          ? field.type
          : "text",
      required: field.required,
      regex: field.regex,
      options: parseGameFieldOptions(field.options),
      sort_order: field.sort_order,
    }),
  );

  let targetData: Record<string, string>;

  try {
    const targetResult = validateTargetData(fields, input.targetData);

    if (!targetResult.success) {
      throw new OrderError("Data akun belum lengkap atau tidak valid.", {
        status: 400,
        code: "INVALID_TARGET",
        fieldErrors: targetResult.errors,
      });
    }

    targetData = targetResult.data;
  } catch (error) {
    if (error instanceof InvalidFieldConfigurationError) {
      console.error(error.message);
      throw new OrderError("Konfigurasi field game tidak valid.", {
        status: 500,
        code: "INVALID_FIELD_CONFIG",
      });
    }
    throw error;
  }

  const settings = await getSiteSettings();
  const totals = computeTotals({ subtotal: product.sell_price });
  const expiresAt = new Date(
    Date.now() + settings.paymentExpiryMinutes * 60_000,
  ).toISOString();

  const snapshot: ProductSnapshot = {
    productId: product.id,
    gameId: game.id,
    gameSlug: game.slug,
    gameName: game.name,
    productName: product.name,
    sku: product.sku,
    supplierSku: product.supplier_sku,
    basePrice: product.base_price,
    sellPrice: product.sell_price,
  };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const orderCode = createOrderCode();

    const { data: inserted, error: insertError } = await admin
      .from("orders")
      .insert({
        order_code: orderCode,
        idempotency_key: input.idempotencyKey,
        profile_id: null,
        product_id: product.id,
        product_snapshot: snapshot,
        target_data: targetData,
        subtotal: totals.subtotal,
        discount: totals.discount,
        fee: totals.fee,
        total: totals.total,
        contact_phone: input.contactPhone,
        contact_email: input.contactEmail || null,
        expires_at: expiresAt,
      })
      .select("*")
      .single();

    if (!insertError && inserted) {
      const order = inserted as OrderRecord;

      try {
        await notifyOrderCreated(order);
      } catch (error) {
        console.error("Notifikasi pesanan baru gagal dikirim.", error);
      }

      return {
        orderCode: order.order_code,
        status: order.status,
        existing: false,
      };
    }

    if (insertError?.code === "23505") {
      // Bisa karena race idempotency key atau tabrakan order_code.
      const duplicate = await findOrderByIdempotencyKey(input.idempotencyKey);
      if (duplicate) {
        return {
          orderCode: duplicate.order_code,
          status: duplicate.status,
          existing: true,
        };
      }
      continue;
    }

    throw insertError ?? new Error("Gagal membuat order.");
  }

  throw new OrderError("Gagal membuat kode pesanan unik. Coba lagi.", {
    status: 503,
    code: "ORDER_CODE_COLLISION",
  });
}
