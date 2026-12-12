import Link from "next/link";
import { redirect } from "next/navigation";

import {
  AdminField,
  AdminHeading,
  AdminNotice,
  AdminPanel,
} from "@/components/admin/AdminUi";
import { Button } from "@/components/ui/Button";
import {
  completeManualRefund,
  refreshSupplierOrder,
} from "@/app/admin/actions";
import { getAdminOrders } from "@/lib/admin/data";
import { formatDateTime, formatIDR, maskPhone } from "@/lib/format";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/lib/orders/types";

function isOrderStatus(value: string): value is OrderStatus {
  return ORDER_STATUSES.includes(value as OrderStatus);
}

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    result?: string;
    status?: string;
    code?: string;
    page?: string;
  }>;
}) {
  const query = await searchParams;
  const status = query.status && isOrderStatus(query.status) ? query.status : "";
  const code = query.code?.trim().slice(0, 50) ?? "";
  const requestedPage = Number(query.page);
  const requestedPageIsValid =
    Number.isInteger(requestedPage) && requestedPage > 0;
  const paginationQuery = new URLSearchParams();
  if (status) paginationQuery.set("status", status);
  if (code) paginationQuery.set("code", code);
  const result = await getAdminOrders({
    status: status || undefined,
    code: code || undefined,
    page: requestedPageIsValid ? requestedPage : 1,
  });
  if (result.page > result.totalPages) {
    const params = new URLSearchParams(paginationQuery);
    params.set("page", String(result.totalPages));
    redirect(`/admin/transaksi?${params.toString()}`);
  }
  const { orders } = result;
  const pageHref = (page: number) =>
    `/admin/transaksi?${new URLSearchParams([
      ...paginationQuery.entries(),
      ["page", String(page)],
    ]).toString()}`;

  return (
    <>
      <AdminHeading
        title="Transaksi"
        description={`Pantau status pembayaran, data tujuan, proses supplier, dan refund. ${result.total} transaksi ditemukan.`}
      />
      <AdminNotice error={query.error} result={query.result} />

      <AdminPanel title="Filter transaksi" className="mb-6">
        <form action="/admin/transaksi" method="get" className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="filter-status" className="mb-1.5 block text-sm font-medium">
              Status
            </label>
            <select
              id="filter-status"
              name="status"
              defaultValue={status}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 text-sm"
            >
              <option value="">Semua status</option>
              {ORDER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {ORDER_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <AdminField
            id="filter-order-code"
            label="Kode pesanan"
            name="code"
            defaultValue={code}
            placeholder="TRX-..."
          />
          <div className="flex items-end">
            <Button type="submit" variant="ghost">Terapkan filter</Button>
          </div>
        </form>
      </AdminPanel>

      {orders.length === 0 ? (
        <p className="rounded-[var(--radius-panel)] border border-line bg-surface p-5 text-sm text-muted">
          Tidak ada pesanan yang cocok. Hapus filter atau tunggu checkout baru.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            return (
              <AdminPanel
                key={order.id}
                title={`${order.order_code} · ${ORDER_STATUS_LABELS[order.status]}`}
                className="p-4 sm:p-6"
              >
                <div className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <Info label="Produk" value={`${order.product_snapshot.gameName} / ${order.product_snapshot.productName}`} />
                  <Info label="Total" value={formatIDR(order.total)} />
                  <Info label="Kontak" value={maskPhone(order.contact_phone)} />
                  <Info label="Dibuat" value={formatDateTime(order.created_at)} />
                  <Info label="Batas pembayaran" value={formatDateTime(order.expires_at)} />
                  <Info label="Ref supplier" value={order.supplier_ref ?? "Belum dikirim"} />
                  <Info label="Status supplier" value={order.supplier_status ?? "Belum ada"} />
                  <Info label="Serial supplier" value={order.supplier_sn ?? "Belum tersedia"} />
                  <Info
                    label="Status refund"
                    value={
                      order.refunds.length
                        ? order.refunds.map((refund) => refund.status).join(", ")
                        : "Belum ada"
                    }
                  />
                  <Info
                    label="Perlu ditinjau"
                    value={order.needs_review ? order.review_reason ?? "Ya" : "Tidak"}
                  />
                </div>

                <details className="mt-4 rounded border border-line p-3">
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">
                    Lihat data tujuan dan ringkasan harga
                  </summary>
                  <dl className="grid gap-3 pt-2 text-sm sm:grid-cols-2">
                    {Object.entries(order.target_data).map(([key, value]) => (
                      <Info key={key} label={key} value={value} />
                    ))}
                    <Info label="Harga modal saat order" value={formatIDR(order.product_snapshot.basePrice)} />
                    <Info label="Harga jual saat order" value={formatIDR(order.product_snapshot.sellPrice)} />
                    <Info label="Subtotal" value={formatIDR(order.subtotal)} />
                    <Info label="Biaya" value={formatIDR(order.fee)} />
                  </dl>
                </details>

                <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
                  {order.status === "PAID" || order.status === "PROCESSING" ? (
                    <form action={refreshSupplierOrder}>
                      <input type="hidden" name="order_id" value={order.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        {order.status === "PAID" ? "Kirim ke supplier" : "Cek ulang supplier"}
                      </Button>
                    </form>
                  ) : null}
                  {order.status === "REFUND_MANUAL" ? (
                    <form action={completeManualRefund} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="order_id" value={order.id} />
                      <AdminField
                        id={`complete-refund-${order.id}-note`}
                        label="Catatan transfer refund"
                        name="note"
                        minLength={3}
                        maxLength={500}
                        required
                      />
                      <Button type="submit" variant="danger" size="sm">
                        Catat refund selesai
                      </Button>
                    </form>
                  ) : null}
                </div>
              </AdminPanel>
            );
          })}
        </div>
      )}
      {result.totalPages > 1 ? (
        <nav
          aria-label="Halaman transaksi"
          className="mt-6 flex items-center justify-between gap-4"
        >
          <span className="text-sm text-muted">
            Halaman {result.page} dari {result.totalPages}
          </span>
          <div className="flex gap-2">
            {result.page > 1 ? (
              <Link
                href={pageHref(result.page - 1)}
                className="flex min-h-11 items-center rounded border border-line px-3 text-sm hover:border-[var(--neon)]"
              >
                Sebelumnya
              </Link>
            ) : null}
            {result.page < result.totalPages ? (
              <Link
                href={pageHref(result.page + 1)}
                className="flex min-h-11 items-center rounded border border-line px-3 text-sm hover:border-[var(--neon)]"
              >
                Berikutnya
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
      <p className="mt-6 text-sm text-muted">
        Pesanan dibuka dari halaman status pelanggan.{" "}
        <Link href="/cek-pesanan" className="underline underline-offset-4 hover:text-ink">
          Buka pencarian pesanan
        </Link>
      </p>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 break-words font-medium">{value}</dd>
    </div>
  );
}
