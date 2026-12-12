import "server-only";

import { getSiteSettings } from "@/lib/site-settings";
import { getMidtransAuthorization, getMidtransConfig } from "./config";

export interface SnapTransaction {
  token: string;
  redirectUrl: string;
}

interface SnapResponse {
  token?: string;
  redirect_url?: string;
  error_messages?: string[];
}

function resolveFinishUrl(orderCode: string) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!siteUrl || !/^https?:\/\//i.test(siteUrl)) return null;

  return `${siteUrl.replace(/\/+$/, "")}/pesanan/${encodeURIComponent(orderCode)}`;
}

function remainingMinutes(expiresAt: string) {
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.min(1440, Math.max(1, Math.ceil(diff / 60_000)));
}

export async function createSnapTransaction({
  orderCode,
  total,
  expiresAt,
  itemName,
  productId,
  contactPhone,
  contactEmail,
}: {
  orderCode: string;
  total: number;
  expiresAt: string;
  itemName: string;
  productId: string;
  contactPhone: string;
  contactEmail: string | null;
}): Promise<SnapTransaction> {
  const { serverKey, snapBaseUrl } = getMidtransConfig();
  const settings = await getSiteSettings();

  const body = {
    transaction_details: {
      order_id: orderCode,
      gross_amount: total,
    },
    item_details: [
      {
        id: productId,
        price: total,
        quantity: 1,
        name: itemName.slice(0, 50),
      },
    ],
    customer_details: {
      phone: contactPhone,
      ...(contactEmail ? { email: contactEmail } : {}),
    },
    enabled_payments: settings.enabledPayments,
    expiry: {
      unit: "minutes",
      duration: remainingMinutes(expiresAt),
    },
    callbacks: (() => {
      const finish = resolveFinishUrl(orderCode);
      return finish ? { finish } : undefined;
    })(),
  };

  let response: Response;

  try {
    response = await fetch(`${snapBaseUrl}/snap/v1/transactions`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: getMidtransAuthorization(serverKey),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error("Midtrans Snap tidak dapat dihubungi.", error);
    throw new Error("MIDTRANS_UNREACHABLE");
  }

  const payload = (await response
    .json()
    .catch(() => ({}))) as SnapResponse;

  if (!response.ok || !payload.token) {
    console.error("Midtrans Snap menolak transaksi.", {
      status: response.status,
      messages: payload.error_messages ?? [],
    });
    throw new Error("MIDTRANS_REJECTED");
  }

  return {
    token: payload.token,
    redirectUrl: payload.redirect_url ?? "",
  };
}
