import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GameArtwork } from "@/components/game/GameCard";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { StatusPoller } from "@/components/orders/StatusPoller";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WhatsappIcon } from "@/components/ui/icons";
import {
  formatDateTime,
  formatIDR,
  maskEmail,
  maskPhone,
  whatsappLink,
} from "@/lib/format";
import { getOrderByCode } from "@/lib/orders/get";
import type { OrderRecord, OrderStatus } from "@/lib/orders/types";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Status Pesanan",
  robots: { index: false, follow: false },
};

function statusAlert(order: OrderRecord) {
  const status: OrderStatus = order.status;
  const expired =
    new Date(order.expires_at).getTime() <= Date.now() &&
    status === "AWAITING_PAYMENT";

  if (expired) {
    return (
      <Alert tone="warning" title="Batas waktu pembayaran habis">
        Pesanan ini tidak dibayar sebelum batas waktu. Silakan buat pesanan baru
        bila masih ingin top up.
      </Alert>
    );
  }

  switch (status) {
    case "AWAITING_PAYMENT":
      return (
        <Alert tone="warning" title="Menunggu pembayaran">
          Selesaikan pembayaran sebelum {formatDateTime(order.expires_at)}.
          Item diproses otomatis setelah pembayaran terverifikasi.
        </Alert>
      );
    case "PAID":
    case "PROCESSING":
      return (
        <Alert tone="info" title="Pesanan sedang diproses">
          Pembayaran sudah diterima. Item sedang dikirim ke akun game kamu.
          Halaman ini akan memperbarui status secara otomatis.
        </Alert>
      );
    case "SUCCESS":
      return (
        <Alert tone="success" title="Top up berhasil">
          Item sudah dikirim ke akun game kamu. Terima kasih sudah top up di{" "}
          {order.product_snapshot.gameName}.
        </Alert>
      );
    case "FAILED":
      return (
        <Alert tone="danger" title="Top up gagal">
          Pembayaran diterima tetapi item gagal dikirim. Pesanan akan masuk
          antrean refund. Hubungi admin bila membutuhkan bantuan.
        </Alert>
      );
    case "REFUND_PENDING":
      return (
        <Alert tone="warning" title="Refund sedang diproses">
          Dana akan dikembalikan ke metode pembayaran asal. Proses refund
          otomatis umumnya selesai dalam beberapa hari kerja.
        </Alert>
      );
    case "REFUNDED":
      return (
        <Alert tone="success" title="Dana sudah dikembalikan">
          Refund untuk pesanan ini sudah selesai. Waktu masuknya dana mengikuti
          kebijakan bank atau penyedia pembayaran.
        </Alert>
      );
    case "REFUND_MANUAL":
      return (
        <Alert tone="danger" title="Refund diproses manual">
          Metode pembayaran ini tidak mendukung refund otomatis. Admin akan
          memproses pengembalian dana secara manual dan menghubungi kamu melalui
          WhatsApp.
        </Alert>
      );
    case "EXPIRED":
      return (
        <Alert tone="warning" title="Pesanan kedaluwarsa">
          Pesanan tidak dibayar sebelum batas waktu. Silakan buat pesanan baru
          bila masih ingin top up.
        </Alert>
      );
    default:
      return null;
  }
}

function statusActions(order: OrderRecord, adminWhatsappUrl: string) {
  const expired =
    new Date(order.expires_at).getTime() <= Date.now() &&
    order.status === "AWAITING_PAYMENT";

  if (order.status === "AWAITING_PAYMENT" && !expired) {
    return (
      <ButtonLink href={`/bayar/${encodeURIComponent(order.order_code)}`}>
        Lanjutkan Pembayaran
      </ButtonLink>
    );
  }

  if (order.status === "EXPIRED") {
    return (
      <ButtonLink
        href={`/game/${order.product_snapshot.gameSlug}`}
        variant="subtle"
      >
        Buat Pesanan Baru
      </ButtonLink>
    );
  }

  if (
    order.status === "FAILED" ||
    order.status === "REFUND_PENDING" ||
    order.status === "REFUND_MANUAL"
  ) {
    return (
      <ButtonLink href={adminWhatsappUrl} variant="subtle">
        <WhatsappIcon width={18} height={18} />
        Hubungi Admin
      </ButtonLink>
    );
  }

  return null;
}

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = await params;
  const [order, settings] = await Promise.all([
    getOrderByCode(orderCode),
    getSiteSettings(),
  ]);

  if (!order) notFound();

  const snapshot = order.product_snapshot;
  const targetEntries = Object.entries(order.target_data ?? {});
  const adminWhatsappUrl = whatsappLink(
    settings.contactWhatsapp,
    `Halo ${settings.name}, saya ingin menanyakan pesanan ${order.order_code}.`,
  );
  const actions = statusActions(order, adminWhatsappUrl);

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/cek-pesanan"
          className="text-xs text-muted transition hover:text-neon"
        >
          ← Cek pesanan lain
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-neon">
              Status pesanan
            </p>
            <h1 className="mt-1 font-display text-2xl">{order.order_code}</h1>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {order.needs_review ? (
          <Alert tone="warning" className="mt-5" title="Pesanan sedang ditinjau">
            Admin sedang memeriksa pesanan ini. Kamu tidak perlu melakukan
            pembayaran ulang. Hubungi admin bila status tidak berubah.
          </Alert>
        ) : null}

        <div className="mt-5 space-y-3">{statusAlert(order)}</div>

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
              <div key={key} className="flex justify-between gap-4 px-4 py-3">
                <dt className="capitalize text-muted">
                  {key.replace(/_/g, " ")}
                </dt>
                <dd className="max-w-[60%] break-words text-right font-medium text-ink">
                  {value}
                </dd>
              </div>
            ))}
            {order.supplier_sn ? (
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Nomor transaksi</dt>
                <dd className="break-all text-right text-ink">
                  {order.supplier_sn}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">WhatsApp</dt>
              <dd className="text-ink">{maskPhone(order.contact_phone)}</dd>
            </div>
            {order.contact_email ? (
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Email</dt>
                <dd className="text-ink">{maskEmail(order.contact_email)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">Dibuat</dt>
              <dd className="text-ink">{formatDateTime(order.created_at)}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">Diperbarui</dt>
              <dd className="text-ink">{formatDateTime(order.updated_at)}</dd>
            </div>
          </dl>
        </div>

        <div className="card-surface mt-5 p-5">
          <h2 className="text-base">Riwayat status</h2>
          <div className="mt-4">
            <OrderTimeline order={order} />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {actions}
            <StatusPoller orderCode={order.order_code} status={order.status} />
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          Simpan kode pesanan ini. Butuh bantuan?{" "}
          <a
            href={adminWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-neon hover:underline"
          >
            Chat admin
          </a>
          .
        </p>
      </div>
    </div>
  );
}
