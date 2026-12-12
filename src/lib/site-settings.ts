import "server-only";

import { unstable_cache } from "next/cache";

import {
  ALLOWED_PAYMENT_METHODS,
  siteConfig,
  type PaymentMethod,
  type SiteConfig,
} from "@/config/site.config";
import { getAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const SITE_SETTINGS_CACHE_TAG = "site-settings";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

type SettingRow = { key: string; value: unknown };

function readString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function readColor(value: unknown, fallback: string) {
  return typeof value === "string" && HEX_COLOR.test(value) ? value : fallback;
}

function readLogoUrl(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.trim()) return fallback;

  const candidate = value.trim();
  const isLocal = candidate.startsWith("/") && !candidate.startsWith("//");
  const isHttps = /^https:\/\//i.test(candidate);

  return isLocal || isHttps ? candidate : fallback;
}

function readNumber(value: unknown, fallback: number, min: number, max: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function readPaymentMethods(value: unknown, fallback: PaymentMethod[]) {
  if (!Array.isArray(value)) return fallback;

  const methods = value.filter(
    (item): item is PaymentMethod =>
      typeof item === "string" &&
      ALLOWED_PAYMENT_METHODS.includes(item as PaymentMethod),
  );

  return methods.length > 0 ? methods : fallback;
}

function mergeSettings(rows: SettingRow[]): SiteConfig {
  const map = new Map(rows.map((row) => [row.key, row.value]));

  const whatsapp = readString(
    map.get("contact_whatsapp"),
    siteConfig.contactWhatsapp,
  ).replace(/\D/g, "");

  return {
    ...siteConfig,
    name: readString(map.get("store_name"), siteConfig.name),
    tagline: readString(map.get("tagline"), siteConfig.tagline),
    description: readString(map.get("description"), siteConfig.description),
    logoUrl: readLogoUrl(map.get("logo_url"), siteConfig.logoUrl),
    primaryColor: readColor(map.get("primary_color"), siteConfig.primaryColor),
    neonColor: readColor(map.get("neon_color"), siteConfig.neonColor),
    contactWhatsapp:
      whatsapp.length >= 9 ? whatsapp : siteConfig.contactWhatsapp,
    contactEmail: readString(
      map.get("contact_email"),
      siteConfig.contactEmail,
    ),
    contactAddress: readString(
      map.get("contact_address"),
      siteConfig.contactAddress,
    ),
    paymentExpiryMinutes: readNumber(
      map.get("payment_expiry_minutes"),
      siteConfig.paymentExpiryMinutes,
      5,
      1440,
    ),
    supplierPendingMinutes: readNumber(
      map.get("supplier_pending_minutes"),
      siteConfig.supplierPendingMinutes,
      5,
      1440,
    ),
    enabledPayments: readPaymentMethods(
      map.get("enabled_payments"),
      siteConfig.enabledPayments,
    ),
  };
}

async function loadSiteSettings(): Promise<SiteConfig> {
  if (!isSupabaseConfigured()) {
    return siteConfig;
  }

  try {
    const { data, error } = await getAdminClient()
      .from("site_settings")
      .select("key, value");

    if (error) throw error;

    return mergeSettings((data ?? []) as SettingRow[]);
  } catch (error) {
    console.error("Gagal membaca site_settings, memakai default.", error);
    return siteConfig;
  }
}

/**
 * Setting dibaca dari server (service role) dan di-cache singkat.
 * Perubahan dari panel admin memanggil revalidateTag(SITE_SETTINGS_CACHE_TAG).
 */
export const getSiteSettings = unstable_cache(
  loadSiteSettings,
  ["site-settings-v1"],
  {
    revalidate: 60,
    tags: [SITE_SETTINGS_CACHE_TAG],
  },
);
