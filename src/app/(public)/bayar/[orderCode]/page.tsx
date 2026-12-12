import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GameArtwork } from "@/components/game/GameCard";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDateTime, formatIDR, maskPhone } from "@/lib/format";
import { getOrderByCode } from "@/lib/orders/get";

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

  const snapshot = order.product_snapshot;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-neon">
              Kode pesanan
            </p>
            <h1 className="mt-1 font-display text-2xl">{order.order_code}</h1>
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
            <div>
              <p className="text-sm font-semibold text-ink">
                {snapshot.gameName}
              </p>
              <p className="text-xs text-muted">{snapshot.productName}</p>
            </div>
            <p className="ml-auto font-display text-lg font-bold text-neon">
              {formatIDR(order.total)}
            </p>
          </div>

          <dl className="divide-y divide-line text-sm">
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">Dibuat</dt>
              <dd className="text-ink">{formatDateTime(order.created_at)}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">Batas bayar</dt>
              <dd className="text-ink">{formatDateTime(order.expires_at)}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">WhatsApp</dt>
              <dd className="text-ink">{maskPhone(order.contact_phone)}</dd>
            </div>
          </dl>
        </div>

        <Alert tone="warning" className="mt-5" title="Pembayaran belum diaktifkan">
          Kode pesanan sudah tersimpan, tetapi integrasi Midtrans Snap belum
          aktif pada tahap pengembangan ini. Jangan lakukan pembayaran di luar
          kanal resmi. Simpan kode pesanan dan kembali lagi setelah pembayaran
          diaktifkan.
        </Alert>

        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href="/" variant="subtle">
            Kembali ke beranda
          </ButtonLink>
          <Link
            href={`/game/${snapshot.gameSlug}`}
            className="inline-flex min-h-11 items-center text-sm text-muted transition hover:text-neon"
          >
            Buat pesanan lain
          </Link>
        </div>
      </div>
    </div>
  );
}
