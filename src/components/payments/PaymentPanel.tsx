"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { PaymentMethod } from "@/config/site.config";
import { PAYMENT_METHOD_LABELS } from "@/config/payment-methods";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ShieldIcon } from "@/components/ui/icons";

import { PaymentCountdown } from "./PaymentCountdown";

interface SnapResult {
  order_id?: string;
  transaction_status?: string;
  status_message?: string;
}

interface SnapApi {
  pay: (
    token: string,
    options?: {
      onSuccess?: (result: SnapResult) => void;
      onPending?: (result: SnapResult) => void;
      onError?: (result: SnapResult) => void;
      onClose?: () => void;
    },
  ) => void;
}

declare global {
  interface Window {
    snap?: SnapApi;
  }
}

const SNAP_SCRIPT_ID = "midtrans-snap-script";

function loadSnapScript(isProduction: boolean, clientKey: string) {
  return new Promise<SnapApi>((resolve, reject) => {
    if (window.snap) {
      resolve(window.snap);
      return;
    }

    const existing = document.getElementById(
      SNAP_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existing) {
      if (window.snap) {
        resolve(window.snap);
        return;
      }

      existing.addEventListener("load", () => {
        if (window.snap) {
          resolve(window.snap);
        } else {
          reject(new Error("SNAP_UNAVAILABLE"));
        }
      });
      existing.addEventListener("error", () => reject(new Error("SNAP_UNAVAILABLE")));
      return;
    }

    const script = document.createElement("script");
    script.id = SNAP_SCRIPT_ID;
    script.src = isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.dataset.clientKey = clientKey;
    script.async = true;
    script.addEventListener("load", () => {
      if (window.snap) {
        resolve(window.snap);
      } else {
        reject(new Error("SNAP_UNAVAILABLE"));
      }
    });
    script.addEventListener("error", () => reject(new Error("SNAP_UNAVAILABLE")));
    document.head.appendChild(script);
  });
}

export function PaymentPanel({
  orderCode,
  expiresAt,
  clientKey,
  isProduction,
  enabledPayments,
  adminWhatsappUrl,
}: {
  orderCode: string;
  expiresAt: string;
  clientKey: string | null;
  isProduction: boolean;
  enabledPayments: PaymentMethod[];
  adminWhatsappUrl: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [expired, setExpired] = useState(
    () => new Date(expiresAt).getTime() <= Date.now(),
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleExpire = useCallback(() => setExpired(true), []);

  const statusUrl = `/pesanan/${encodeURIComponent(orderCode)}`;

  async function handlePay() {
    if (loading || expired) return;

    if (!clientKey) {
      setError(
        "Pembayaran Midtrans belum dikonfigurasi. Hubungi admin untuk menyelesaikan pesanan.",
      );
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const response = await fetch("/api/payments/snap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderCode }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        token?: string;
        redirectUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.token) {
        setError(
          data.error ??
            "Pembayaran belum dapat dimulai. Silakan coba lagi beberapa saat lagi.",
        );
        return;
      }

      let snap: SnapApi;

      try {
        snap = await loadSnapScript(isProduction, clientKey);
      } catch {
        // Fallback ke halaman pembayaran Midtrans jika script popup gagal dimuat.
        if (data.redirectUrl) {
          window.location.assign(data.redirectUrl);
          return;
        }

        setError(
          "Halaman pembayaran tidak dapat dimuat. Periksa koneksi lalu coba lagi.",
        );
        return;
      }

      snap.pay(data.token, {
        onSuccess: () => router.push(statusUrl),
        onPending: () => router.push(statusUrl),
        onError: () => {
          setError(
            "Pembayaran gagal diproses. Coba metode lain atau hubungi admin.",
          );
        },
        onClose: () => {
          setNotice(
            "Jendela pembayaran ditutup. Pesanan tetap tersimpan dan bisa dibayar selama belum kedaluwarsa.",
          );
        },
      });
    } catch {
      setError(
        "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <PaymentCountdown expiresAt={expiresAt} onExpire={handleExpire} />

      <div>
        <p className="text-xs uppercase tracking-wider text-muted">
          Metode pembayaran tersedia
        </p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {enabledPayments.map((method) => (
            <li
              key={method}
              className="rounded-[var(--radius-pill)] border border-line bg-surface-2 px-3 py-1 text-xs text-muted"
            >
              {PAYMENT_METHOD_LABELS[method] ?? method}
            </li>
          ))}
        </ul>
      </div>

      {!clientKey ? (
        <Alert tone="warning" title="Pembayaran belum tersedia">
          Integrasi Midtrans belum dikonfigurasi. Hubungi admin melalui WhatsApp
          untuk menyelesaikan pesanan ini.
        </Alert>
      ) : expired ? (
        <Alert tone="warning" title="Batas waktu pembayaran habis">
          Pesanan ini sudah kedaluwarsa dan tidak dapat dibayar. Silakan buat
          pesanan baru.
        </Alert>
      ) : (
        <Button
          onClick={() => void handlePay()}
          loading={loading}
          size="lg"
          className="w-full"
        >
          Bayar Sekarang
        </Button>
      )}

      {notice ? <Alert tone="info">{notice}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="flex flex-col gap-2 text-center text-xs text-muted">
        <Link href={statusUrl} className="text-neon hover:underline">
          Cek status pesanan
        </Link>
        <a
          href={adminWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-ink"
        >
          Butuh bantuan? Hubungi admin
        </a>
      </div>

      <p className="flex items-start gap-2 text-[11px] text-muted">
        <ShieldIcon
          width={15}
          height={15}
          className="mt-0.5 shrink-0 text-success"
        />
        Pembayaran diproses oleh Midtrans. Status dikonfirmasi ke server sebelum
        pesanan diproses.
      </p>
    </div>
  );
}
