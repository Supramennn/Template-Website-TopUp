"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { writeAdminAudit } from "@/lib/admin/audit";
import { requireAdminIdentity } from "@/lib/admin/auth";
import { SITE_SETTINGS_CACHE_TAG } from "@/lib/site-settings";
import { computeSellPrice } from "@/lib/pricing";
import { fulfillOrder } from "@/lib/orders/fulfillment";
import { getAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getClientIp } from "@/lib/request";
import { syncSupplierProducts } from "@/lib/supplier/sync";
import { SupplierConfigError } from "@/lib/supplier";

const DATABASE_INTEGER_MAX = 2_147_483_647;

const integerSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().min(0).max(DATABASE_INTEGER_MAX));

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      !value ||
      (value.startsWith("/") && !value.startsWith("//")) ||
      /^https:\/\//i.test(value),
  );

const gameSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(80),
  name: z.string().trim().min(1).max(120),
  publisher: z.string().trim().max(120),
  image_url: optionalUrlSchema,
  description: z.string().trim().max(1000),
  sort_order: integerSchema,
});

const gameFieldSchema = z.object({
  id: z.string().uuid().optional(),
  game_id: z.string().uuid(),
  key: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,49}$/),
  label: z.string().trim().min(1).max(80),
  type: z.enum(["text", "number", "select"]),
  required: z.boolean(),
  regex: z
    .string()
    .trim()
    .max(200)
    .refine((value) => {
      if (!value) return true;
      if (/\([^)]*[+*][^)]*\)[+*{]/.test(value)) return false;
      try {
        new RegExp(value);
        return true;
      } catch {
        return false;
      }
    }),
  options: z.array(z.object({ label: z.string().trim().min(1).max(80), value: z.string().trim().min(1).max(80) })).max(30),
  sort_order: integerSchema,
});

const productSchema = z.object({
  id: z.string().uuid().optional(),
  game_id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().min(1).max(100),
  supplier_sku: z.string().trim().max(100),
  base_price: integerSchema,
  margin_type: z.enum(["percent", "flat"]),
  margin_value: integerSchema,
  sort_order: integerSchema,
});

const settingsSchema = z.object({
  store_name: z.string().trim().min(1).max(120),
  tagline: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(500),
  logo_url: optionalUrlSchema,
  primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  neon_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  contact_whatsapp: z.string().regex(/^\d{9,15}$/),
  contact_email: z.string().trim().email().max(254),
  contact_address: z.string().trim().max(300),
  payment_expiry_minutes: z.number().int().min(5).max(1440),
  supplier_pending_minutes: z.number().int().min(5).max(1440),
  enabled_payments: z
    .array(
      z.enum([
        "other_qris",
        "bca_va",
        "bni_va",
        "bri_va",
        "permata_va",
        "cimb_va",
        "echannel",
        "gopay",
        "shopeepay",
        "dana",
      ]),
    )
    .min(1),
});

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function optionalUuid(value: string) {
  return value ? value : undefined;
}

function checkbox(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function relativeLuminance(color: string) {
  const channels = [1, 3, 5].map((offset) =>
    Number.parseInt(color.slice(offset, offset + 2), 16) / 255,
  );
  const [red, green, blue] = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function hasContrast(foreground: string, background: string, minimum = 4.5) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  return ratio >= minimum;
}

function redirectResult(path: string, result: string) {
  revalidatePath(path);
  redirect(`${path}?result=${encodeURIComponent(result)}`);
}

function invalidateStorefront() {
  revalidateTag(SITE_SETTINGS_CACHE_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
}

export async function adminLogout() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  redirect("/admin/login");
}

export async function saveGame(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const parsed = gameSchema.safeParse({
    id: optionalUuid(formString(formData, "id")),
    slug: formString(formData, "slug"),
    name: formString(formData, "name"),
    publisher: formString(formData, "publisher"),
    image_url: formString(formData, "image_url"),
    description: formString(formData, "description"),
    sort_order: formString(formData, "sort_order") || "0",
  });

  if (!parsed.success) redirect("/admin/game?error=invalid");

  const { id, ...values } = parsed.data;
  const client = getAdminClient();
  const { data, error } = id
    ? await client
        .from("games")
        .update({
          ...values,
          publisher: values.publisher || null,
          image_url: values.image_url || null,
          description: values.description || null,
        })
        .eq("id", id)
        .select("id")
        .single()
    : await client
        .from("games")
        .insert({
          ...values,
          publisher: values.publisher || null,
          image_url: values.image_url || null,
          description: values.description || null,
        })
        .select("id")
        .single();

  if (error) throw error;
  await writeAdminAudit({
    actorId: adminUser.id,
    action: id ? "game.updated" : "game.created",
    entity: "games",
    entityId: data.id,
  });
  invalidateStorefront();
  redirectResult("/admin/game", "saved");
}

export async function toggleGame(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const id = formString(formData, "id");
  if (!z.string().uuid().safeParse(id).success) {
    redirect("/admin/game?error=invalid");
  }

  const client = getAdminClient();
  const { data: current, error: loadError } = await client
    .from("games")
    .select("is_active")
    .eq("id", id)
    .maybeSingle();

  if (loadError) throw loadError;
  if (!current) redirect("/admin/game?error=failed");

  const { data, error } = await client
    .from("games")
    .update({ is_active: !current.is_active })
    .eq("id", id)
    .eq("is_active", current.is_active)
    .select("id, is_active")
    .maybeSingle();

  if (error) throw error;
  if (!data) redirect("/admin/game?error=failed");

  await writeAdminAudit({
    actorId: adminUser.id,
    action: "game.active_toggled",
    entity: "games",
    entityId: id,
    meta: { is_active: data.is_active },
  });
  invalidateStorefront();
  redirectResult("/admin/game", "toggled");
}

export async function deleteGame(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const id = formString(formData, "id");
  if (!z.string().uuid().safeParse(id).success) {
    redirect("/admin/game?error=invalid");
  }

  const { data, error } = await getAdminClient().rpc("admin_delete_empty_game", {
    p_game_id: id,
    p_actor_id: adminUser.id,
    p_ip: getClientIp(await headers()),
  });

  if (error) throw error;
  if (!data) redirect("/admin/game?error=conflict");

  invalidateStorefront();
  redirectResult("/admin/game", "deleted");
}

export async function saveGameField(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const required = checkbox(formData, "required");
  const optionsText = formString(formData, "options");
  let options: unknown[] = [];

  if (optionsText) {
    try {
      const parsedOptions: unknown = JSON.parse(optionsText);
      if (!Array.isArray(parsedOptions)) redirect("/admin/game?error=invalid");
      options = parsedOptions;
    } catch {
      redirect("/admin/game?error=invalid");
    }
  }

  const parsed = gameFieldSchema.safeParse({
    id: optionalUuid(formString(formData, "id")),
    game_id: formString(formData, "game_id"),
    key: formString(formData, "key"),
    label: formString(formData, "label"),
    type: formString(formData, "type"),
    required,
    regex: formString(formData, "regex"),
    options,
    sort_order: formString(formData, "sort_order") || "0",
  });

  if (!parsed.success) redirect("/admin/game?error=invalid");

  const { id, ...values } = parsed.data;
  if (values.type === "select" && values.options.length === 0) {
    redirect("/admin/game?error=invalid");
  }
  if (values.type !== "select" && values.options.length > 0) {
    redirect("/admin/game?error=invalid");
  }

  const payload = {
    ...values,
    regex: values.regex || null,
    options: values.options.length ? values.options : null,
  };
  const client = getAdminClient();
  const { data, error } = id
    ? await client
        .from("game_fields")
        .update(payload)
        .eq("id", id)
        .eq("game_id", values.game_id)
        .select("id")
        .single()
    : await client
        .from("game_fields")
        .insert(payload)
        .select("id")
        .single();

  if (error) throw error;
  await writeAdminAudit({
    actorId: adminUser.id,
    action: id ? "game_field.updated" : "game_field.created",
    entity: "game_fields",
    entityId: data.id,
  });
  invalidateStorefront();
  redirectResult("/admin/game", "saved");
}

export async function deleteGameField(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const id = formString(formData, "id");
  if (!z.string().uuid().safeParse(id).success) {
    redirect("/admin/game?error=invalid");
  }

  const { error } = await getAdminClient()
    .from("game_fields")
    .delete()
    .eq("id", id);

  if (error) throw error;
  await writeAdminAudit({
    actorId: adminUser.id,
    action: "game_field.deleted",
    entity: "game_fields",
    entityId: id,
  });
  invalidateStorefront();
  redirectResult("/admin/game", "deleted");
}

export async function saveProduct(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const parsed = productSchema.safeParse({
    id: optionalUuid(formString(formData, "id")),
    game_id: formString(formData, "game_id"),
    name: formString(formData, "name"),
    sku: formString(formData, "sku"),
    supplier_sku: formString(formData, "supplier_sku"),
    base_price: formString(formData, "base_price"),
    margin_type: formString(formData, "margin_type"),
    margin_value: formString(formData, "margin_value"),
    sort_order: formString(formData, "sort_order") || "0",
  });

  if (!parsed.success) redirect("/admin/produk?error=invalid");

  let sellPrice: number;
  try {
    sellPrice = computeSellPrice(
      parsed.data.base_price,
      parsed.data.margin_type,
      parsed.data.margin_value,
    );
  } catch {
    redirect("/admin/produk?error=invalid");
  }

  if (sellPrice > DATABASE_INTEGER_MAX) {
    redirect("/admin/produk?error=invalid");
  }

  const { id, ...values } = parsed.data;
  const payload = {
    ...values,
    supplier_sku: values.supplier_sku || null,
    sell_price: sellPrice,
  };
  const client = getAdminClient();
  const { data, error } = id
    ? await client
        .from("products")
        .update(payload)
        .eq("id", id)
        .select("id")
        .single()
    : await client.from("products").insert(payload).select("id").single();

  if (error) throw error;
  await writeAdminAudit({
    actorId: adminUser.id,
    action: id ? "product.updated" : "product.created",
    entity: "products",
    entityId: data.id,
    meta: {
      base_price: values.base_price,
      sell_price: sellPrice,
      margin_type: values.margin_type,
      margin_value: values.margin_value,
    },
  });
  invalidateStorefront();
  redirectResult("/admin/produk", "saved");
}

export async function toggleProduct(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const id = formString(formData, "id");
  if (!z.string().uuid().safeParse(id).success) {
    redirect("/admin/produk?error=invalid");
  }

  const client = getAdminClient();
  const { data: current, error: loadError } = await client
    .from("products")
    .select("is_active, supplier_active")
    .eq("id", id)
    .maybeSingle();

  if (loadError) throw loadError;
  if (!current) redirect("/admin/produk?error=failed");
  if (!current.is_active && !current.supplier_active) {
    redirect("/admin/produk?error=supplier_unavailable");
  }

  const { data, error } = await client
    .from("products")
    .update({ is_active: !current.is_active })
    .eq("id", id)
    .eq("is_active", current.is_active)
    .select("id, is_active")
    .maybeSingle();

  if (error) throw error;
  if (!data) redirect("/admin/produk?error=failed");

  await writeAdminAudit({
    actorId: adminUser.id,
    action: "product.active_toggled",
    entity: "products",
    entityId: id,
    meta: { is_active: data.is_active },
  });
  invalidateStorefront();
  redirectResult("/admin/produk", "toggled");
}

export async function deleteProduct(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const id = formString(formData, "id");
  if (!z.string().uuid().safeParse(id).success) {
    redirect("/admin/produk?error=invalid");
  }

  const client = getAdminClient();
  const { count, error: countError } = await client
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("product_id", id);

  if (countError) throw countError;
  if ((count ?? 0) > 0) redirect("/admin/produk?error=conflict");

  const { error } = await client.from("products").delete().eq("id", id);
  if (error) throw error;
  await writeAdminAudit({
    actorId: adminUser.id,
    action: "product.deleted",
    entity: "products",
    entityId: id,
  });
  invalidateStorefront();
  redirectResult("/admin/produk", "deleted");
}

export async function updateSiteSettings(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const enabledPayments = formData
    .getAll("enabled_payments")
    .filter((value): value is string => typeof value === "string");

  const parsed = settingsSchema.safeParse({
    store_name: formString(formData, "store_name"),
    tagline: formString(formData, "tagline"),
    description: formString(formData, "description"),
    logo_url: formString(formData, "logo_url"),
    primary_color: formString(formData, "primary_color"),
    neon_color: formString(formData, "neon_color"),
    contact_whatsapp: formString(formData, "contact_whatsapp").replace(/\D/g, ""),
    contact_email: formString(formData, "contact_email"),
    contact_address: formString(formData, "contact_address"),
    payment_expiry_minutes: Number(formString(formData, "payment_expiry_minutes")),
    supplier_pending_minutes: Number(formString(formData, "supplier_pending_minutes")),
    enabled_payments: enabledPayments,
  });

  if (!parsed.success) redirect("/admin/pengaturan?error=invalid");
  if (
    !hasContrast(parsed.data.primary_color, "#050B1A") ||
    !hasContrast(parsed.data.primary_color, "#02101F") ||
    !hasContrast(parsed.data.neon_color, "#050B1A")
  ) {
    redirect("/admin/pengaturan?error=invalid");
  }

  const rows = Object.entries(parsed.data).map(([key, value]) => ({
    key,
    value,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await getAdminClient()
    .from("site_settings")
    .upsert(rows, { onConflict: "key" });

  if (error) throw error;
  await writeAdminAudit({
    actorId: adminUser.id,
    action: "site_settings.updated",
    entity: "site_settings",
    meta: { keys: rows.map((row) => row.key) },
  });
  invalidateStorefront();
  redirectResult("/admin/pengaturan", "saved");
}

export async function syncSupplierCatalog() {
  const adminUser = await requireAdminIdentity();
  let result;

  try {
    result = await syncSupplierProducts();
  } catch (error) {
    if (error instanceof SupplierConfigError) {
      redirect("/admin/produk?error=unavailable");
    }
    throw error;
  }

  await writeAdminAudit({
    actorId: adminUser.id,
    action: "supplier.products_synced",
    entity: "products",
    meta: { ...result },
  });
  invalidateStorefront();
  redirectResult("/admin/produk", "synced");
}

export async function refreshSupplierOrder(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const orderId = formString(formData, "order_id");
  if (!z.string().uuid().safeParse(orderId).success) {
    redirect("/admin/transaksi?error=invalid");
  }

  const { data: order, error } = await getAdminClient()
    .from("orders")
    .select("id, order_code, status")
    .eq("id", orderId)
    .maybeSingle();

  if (error) throw error;
  if (!order || !["PAID", "PROCESSING"].includes(order.status)) {
    redirect("/admin/transaksi?error=failed");
  }

  const outcome =
    order.status === "PAID"
      ? await fulfillOrder(order.id)
      : await fulfillOrder(order.id, { forceCheck: true });

  if (outcome === "missing" || outcome === "skipped") {
    redirect("/admin/transaksi?error=failed");
  }

  await writeAdminAudit({
    actorId: adminUser.id,
    action: "order.supplier_checked",
    entity: "orders",
    entityId: order.id,
    meta: { order_code: order.order_code, outcome },
  });
  revalidatePath("/admin/transaksi");
  redirect(
    order.status === "PAID"
      ? "/admin/transaksi?result=sent"
      : "/admin/transaksi?result=checked",
  );
}

export async function completeManualRefund(formData: FormData) {
  const adminUser = await requireAdminIdentity();
  const orderId = formString(formData, "order_id");
  const note = formString(formData, "note");
  if (!z.string().uuid().safeParse(orderId).success || note.length < 3 || note.length > 500) {
    redirect("/admin/transaksi?error=invalid");
  }

  const ip = getClientIp(await headers());
  const { data, error } = await getAdminClient().rpc("complete_manual_refund", {
    p_order_id: orderId,
    p_actor_id: adminUser.id,
    p_note: note,
    p_ip: ip,
  });

  if (error) throw error;
  if (!data) redirect("/admin/transaksi?error=failed");
  revalidatePath("/admin/transaksi");
  redirect("/admin/transaksi?result=refunded");
}
