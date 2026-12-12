import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { GameArtwork } from "@/components/game/GameCard";
import { PaymentPanel } from "@/components/payments/PaymentPanel";
import { Alert } from "@/components/ui/Alert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ClockIcon } from "@/components/ui/icons";
import { formatDateTime, formatIDR, whatsappLink } from "@/lib/format";
import { getOrderByCode } from "@/lib/orders/get";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pembayaran",
  robots: { index: false, follow: false },
};

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = await params;
  const order = await getOrderByCode(orderCode);

  if (!order) notFound();

  if (order.status !== "AWAITING_PAYMENT") {
    redirect(`/pesanan/${encodeURIComponent(order.order_code)}`);
  }

  const settings = await getSiteSettings();
  const snapshot = order.product_snapshot;
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? null;
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const targetEntries = Object.entries(order.target_data ?? {});

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-neon">
                Kode pesanan
              </p>
              <h1 className="mt-1 font-display text-2xl">
                {order.order_code}
              </h1>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <div className="card-surface mt-5 overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line p-4">
              <div className="size-14 shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line">
                <GameArtwork
                  src={null}
                  alt={snapshot.gameName}
                  className="size-full"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {snapshot.gameName}
                </p>
                <p className="truncate text-xs text-muted">
                  {snapshot.productName}
                </p>
              </div>
              <p className="ml-auto shrink-0 font-display text-lg font-bold text-neon">
                {formatIDR(order.total)}
              </p>
            </div>

            <dl className="divide-y divide-line text-sm">
              {targetEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="flex justify-between gap-4 px-4 py-3"
                >
                  <dt className="capitalize text-muted">
                    {key.replace(/_/g, " ")}
                  </dt>
                  <dd className="max-w-[60%] break-words text-right font-medium text-ink">
                    {value}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Dibuat</dt>
                <dd className="text-ink">
                  {formatDateTime(order.created_at)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Batas bayar</dt>
                <dd className="text-ink">
                  {formatDateTime(order.expires_at)}
                </dd>
              </div>
            </dl>
          </div>

          <Alert tone="info" className="mt-5" title="Simpan kode pesanan">
            Kode <strong>{order.order_code}</strong> dipakai untuk mengecek
            status dan menghubungi admin. Pembayaran harus diselesaikan sebelum{" "}
            {formatDateTime(order.expires_at)}.
          </Alert>
        </div>

        <div className="card-surface h-fit p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ClockIcon width={18} height={18} className="text-neon" />
            <h2 className="text-lg">Selesaikan pembayaran</h2>
          </div>
          <p className="mt-1 text-sm text-muted">
            Pilih metode di jendela Midtrans. Item diproses otomatis setelah
            pembayaran terverifikasi.
          </p>

          <div className="mt-5">
            <PaymentPanel
              orderCode={order.order_code}
              expiresAt={order.expires_at}
              clientKey={clientKey}
              isProduction={isProduction}
              enabledPayments={settings.enabledPayments}
              adminWhatsappUrl={whatsappLink(
                settings.contactWhatsapp,
                `Halo ${settings.name}, saya butuh bantuan untuk pesanan ${order.order_code}.`,
              )}
            />
          </div>

          <div className="mt-5 border-t border-line pt-4 text-xs text-muted">
            <p>
              Total:{" "}
              <strong className="text-ink">{formatIDR(order.total)}</strong>
            </p>
            <p className="mt-1">
              Jangan membayar ke rekening pribadi di luar kanal resmi Midtrans.
            </p>
            <Link href="/" className="mt-2 inline-block text-neon hover:underline">
              Kembali ke beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
