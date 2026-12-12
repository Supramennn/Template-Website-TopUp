import "server-only";

import { computeSellPrice } from "@/lib/pricing";
import { notifyAdmin } from "@/lib/notify/whatsapp";
import { getAdminClient } from "@/lib/supabase/admin";

import { getSupplierAdapter, SupplierConfigError } from "./index";
import type { SupplierProduct } from "./types";

const MAX_DATABASE_INTEGER = 2_147_483_647;

export interface SupplierSyncResult {
  received: number;
  updated: number;
  unavailable: number;
  unmatched: number;
}

async function disableSupplierProducts(reason: string) {
  const { data, error } = await getAdminClient()
    .from("products")
    .update({ supplier_active: false })
    .not("supplier_sku", "is", null)
    .select("id");

  if (error) throw error;
  const { error: auditError } = await getAdminClient()
    .from("audit_logs")
    .insert({
      action: "supplier.products_disabled",
      entity: "products",
      meta: { reason, count: data?.length ?? 0 },
    });

  if (auditError) throw auditError;
  await notifyAdmin(
    `Produk dengan SKU supplier dinonaktifkan sementara. Alasan: ${reason}. Periksa koneksi supplier sebelum mengaktifkannya kembali.`,
  );
  return data?.length ?? 0;
}

function validateSupplierProducts(products: SupplierProduct[]) {
  const seen = new Set<string>();

  for (const product of products) {
    if (
      !product.sku.trim() ||
      product.sku.length > 100 ||
      !Number.isSafeInteger(product.price) ||
      product.price < 0 ||
      product.price > MAX_DATABASE_INTEGER
    ) {
      throw new Error("Supplier mengirim data produk atau harga yang tidak valid.");
    }

    if (seen.has(product.sku)) {
      throw new Error("Supplier mengirim SKU duplikat, sinkronisasi dibatalkan.");
    }

    seen.add(product.sku);
  }

  return products;
}

export async function syncSupplierProducts(): Promise<SupplierSyncResult> {
  const adapter = getSupplierAdapter();
  if (!adapter.listProducts) {
    throw new SupplierConfigError(
      `Adapter "${adapter.name}" belum mendukung sinkronisasi produk.`,
    );
  }

  if (adapter.checkBalance) {
    let balance;
    try {
      balance = await adapter.checkBalance();
    } catch (error) {
      await disableSupplierProducts("status saldo supplier tidak dapat diperiksa");
      throw error;
    }

    if (!balance.ok) {
      const unavailable = await disableSupplierProducts(
        "supplier melaporkan saldo atau layanan tidak tersedia",
      );
      return { received: 0, updated: 0, unavailable, unmatched: 0 };
    }
    if (
      typeof balance.balance === "number" &&
      (!Number.isFinite(balance.balance) || balance.balance <= 0)
    ) {
      const unavailable = await disableSupplierProducts(
        "saldo supplier kosong atau tidak valid",
      );
      return { received: 0, updated: 0, unavailable, unmatched: 0 };
    }
  }

  let products: SupplierProduct[];
  try {
    products = validateSupplierProducts(await adapter.listProducts());
  } catch (error) {
    await disableSupplierProducts("sinkronisasi katalog supplier gagal");
    throw error;
  }
  const result: SupplierSyncResult = {
    received: products.length,
    updated: 0,
    unavailable: 0,
    unmatched: 0,
  };
  const admin = getAdminClient();
  const { data: linkedProducts, error: linkedError } = await admin
    .from("products")
    .select("id, supplier_sku")
    .not("supplier_sku", "is", null);

  if (linkedError) throw linkedError;

  const supplierSkus = new Set(products.map((product) => product.sku));
  const missingSkus = ((linkedProducts ?? []) as Array<{
    supplier_sku: string | null;
  }>).filter(
    (product) => product.supplier_sku && !supplierSkus.has(product.supplier_sku),
  ).length;

  const { error: startAuditError } = await admin.from("audit_logs").insert({
    action: "supplier.products_sync_started",
    entity: "products",
    meta: { received: products.length },
  });

  if (startAuditError) throw startAuditError;

  const { error: disableError } = await admin
    .from("products")
    .update({ supplier_active: false })
    .not("supplier_sku", "is", null);

  if (disableError) throw disableError;
  result.unavailable += missingSkus;

  for (const supplierProduct of products) {
    const { data: current, error: lookupError } = await admin
      .from("products")
      .select("id, margin_type, margin_value")
      .eq("supplier_sku", supplierProduct.sku)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!current) {
      result.unmatched += 1;
      continue;
    }

    const sellPrice = computeSellPrice(
      supplierProduct.price,
      current.margin_type,
      current.margin_value,
    );
    if (sellPrice > MAX_DATABASE_INTEGER) {
      throw new Error(
        `Harga jual hasil perhitungan untuk SKU ${supplierProduct.sku} melebihi batas database.`,
      );
    }

    const patch: {
      base_price: number;
      sell_price: number;
      synced_at: string;
      supplier_active: boolean;
    } = {
      base_price: supplierProduct.price,
      sell_price: sellPrice,
      synced_at: new Date().toISOString(),
      supplier_active: supplierProduct.isActive,
    };

    if (!supplierProduct.isActive) {
      result.unavailable += 1;
    }

    const { error: updateError } = await admin
      .from("products")
      .update(patch)
      .eq("id", current.id);

    if (updateError) throw updateError;
    result.updated += 1;
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    action: "supplier.products_synced",
    entity: "products",
    meta: { ...result },
  });

  if (auditError) throw auditError;
  return result;
}
