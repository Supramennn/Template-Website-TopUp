import "server-only";

import { formatDateTime, formatIDR } from "@/lib/format";
import type { OrderRecord } from "@/lib/orders/types";
import { getSiteSettings } from "@/lib/site-settings";

let warnedMissingToken = false;

function siteBaseUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!value || !/^https?:\/\//i.test(value)) return null;
  return value.replace(/\/+$/, "");
}

function orderUrl(orderCode: string) {
  const base = siteBaseUrl();
  return base ? `${base}/pesanan/${encodeURIComponent(orderCode)}` : null;
}

function paymentUrl(orderCode: string) {
  const base = siteBaseUrl();
  return base ? `${base}/bayar/${encodeURIComponent(orderCode)}` : null;
}

/**
 * Kirim pesan lewat gateway WhatsApp yang kompatibel dengan Fonnte
 * (POST form-urlencoded + header Authorization).
 * Kegagalan notifikasi tidak boleh menggagalkan transaksi.
 */
export async function sendWhatsApp({
  to,
  message,
}: {
  to: string;
  message: string;
}) {
  const token = process.env.WA_GATEWAY_TOKEN;
  const url = process.env.WA_GATEWAY_URL ?? "https://api.fonnte.com/send";

  if (!token) {
    if (process.env.NODE_ENV !== "production" && !warnedMissingToken) {
      warnedMissingToken = true;
      console.warn(
        "WA_GATEWAY_TOKEN belum diisi. Notifikasi WhatsApp dilewati di development.",
      );
    }
    return false;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ target: to, message }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      console.error("Gateway WhatsApp menolak pesan.", response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Gagal mengirim WhatsApp.", error);
    return false;
  }
}

export async function notifyOrderCreated(order: OrderRecord) {
  try {
    const settings = await getSiteSettings();
    const link = paymentUrl(order.order_code);
    const message = [
      `Halo! Pesanan ${order.order_code} di ${settings.name} sudah dibuat.`,
      `${order.product_snapshot.gameName} - ${order.product_snapshot.productName}`,
      `Total: ${formatIDR(order.total)}`,
      `Bayar sebelum ${formatDateTime(order.expires_at)}.`,
      link ? `Link pembayaran: ${link}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    return await sendWhatsApp({ to: order.contact_phone, message });
  } catch (error) {
    console.error("Gagal menyiapkan notifikasi pesanan baru.", error);
    return false;
  }
}

export async function notifyOrderSuccess(order: OrderRecord) {
  try {
    const settings = await getSiteSettings();
    const message = [
      `Top up berhasil! ${order.order_code}`,
      `${order.product_snapshot.gameName} - ${order.product_snapshot.productName}`,
      order.supplier_sn ? `Nomor transaksi: ${order.supplier_sn}` : "",
      `Terima kasih sudah top up di ${settings.name}.`,
    ]
      .filter(Boolean)
      .join("\n");

    return await sendWhatsApp({ to: order.contact_phone, message });
  } catch (error) {
    console.error("Gagal menyiapkan notifikasi sukses.", error);
    return false;
  }
}

/**
 * Notifikasi untuk status refund. Dipanggil sekali saat transisi terjadi,
 * bukan setiap kali cron berjalan.
 */
export async function notifyRefundStatus(order: OrderRecord) {
  try {
    const settings = await getSiteSettings();
    const link = orderUrl(order.order_code);

    const headline =
      order.status === "REFUNDED"
        ? "Refund selesai"
        : order.status === "REFUND_MANUAL"
          ? "Refund diproses manual"
          : "Top up gagal, refund diproses";

    const detail =
      order.status === "REFUNDED"
        ? `Dana ${formatIDR(order.total)} sudah dikembalikan ke metode pembayaran asal.`
        : order.status === "REFUND_MANUAL"
          ? `Dana ${formatIDR(order.total)} akan dikembalikan manual oleh admin. Admin akan menghubungi kamu melalui WhatsApp.`
          : `Dana ${formatIDR(order.total)} sedang diproses untuk dikembalikan. Proses otomatis umumnya selesai dalam beberapa hari kerja.`;

    const message = [
      `${headline}: ${order.order_code}`,
      `${order.product_snapshot.gameName} - ${order.product_snapshot.productName}`,
      detail,
      link ? `Cek status: ${link}` : "",
      `Butuh bantuan? Hubungi admin ${settings.name}.`,
    ]
      .filter(Boolean)
      .join("\n");

    return await sendWhatsApp({ to: order.contact_phone, message });
  } catch (error) {
    console.error("Gagal menyiapkan notifikasi refund.", error);
    return false;
  }
}

export async function notifyAdmin(message: string) {
  const adminNumber = process.env.WA_ADMIN_NUMBER;

  if (!adminNumber) return false;

  try {
    return await sendWhatsApp({ to: adminNumber, message });
  } catch (error) {
    console.error("Gagal mengirim notifikasi admin.", error);
    return false;
  }
}
