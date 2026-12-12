import { AdminHeading, AdminPanel } from "@/components/admin/AdminUi";
import {
  getAdminOrderSummary,
  getAdminSalesReport,
  getJakartaDate,
  shiftDate,
} from "@/lib/admin/reports";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/orders/types";
import { formatIDR } from "@/lib/format";
import { getSupplierAdapter } from "@/lib/supplier";

const statusOrder: OrderStatus[] = [
  "AWAITING_PAYMENT",
  "PAID",
  "PROCESSING",
  "SUCCESS",
  "FAILED",
  "EXPIRED",
  "REFUND_PENDING",
  "REFUND_MANUAL",
  "REFUNDED",
];

export default async function AdminDashboardPage() {
  const today = getJakartaDate();
  const weekStart = shiftDate(today, -6);
  const adapter = getSupplierAdapter();
  const [summary, sales, supplierBalance] = await Promise.all([
    getAdminOrderSummary(today, today),
    getAdminSalesReport(weekStart, today),
    adapter.checkBalance ? adapter.checkBalance() : Promise.resolve(null),
  ]);
  const counts = new Map(
    summary.map((row) => [row.status, Number(row.order_count)]),
  );

  const dailyTotals = new Map<
    string,
    { orders: number; successful: number; revenue: number; profit: number }
  >();

  for (const row of sales) {
    const current = dailyTotals.get(row.report_date) ?? {
      orders: 0,
      successful: 0,
      revenue: 0,
      profit: 0,
    };
    current.orders += Number(row.order_count);
    current.successful += Number(row.successful_orders);
    current.revenue += Number(row.revenue);
    current.profit += Number(row.gross_profit);
    dailyTotals.set(row.report_date, current);
  }

  const totalRevenue = sales.reduce(
    (total, row) => total + Number(row.revenue),
    0,
  );
  const totalProfit = sales.reduce(
    (total, row) => total + Number(row.gross_profit),
    0,
  );

  return (
    <>
      <AdminHeading
        title="Ringkasan toko"
        description={`Pesanan hari ini, ${today} WIB. Omzet dan laba dihitung dari pesanan sukses pada tujuh hari terakhir.`}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <Metric label="Omzet 7 hari" value={formatIDR(totalRevenue)} />
        <Metric label="Laba kotor 7 hari" value={formatIDR(totalProfit)} />
        <Metric
          label="Pesanan hari ini"
          value={String(
            statusOrder.reduce((total, status) => total + (counts.get(status) ?? 0), 0),
          )}
        />
        <Metric
          label="Pesanan sukses hari ini"
          value={String(counts.get("SUCCESS") ?? 0)}
        />
        <Metric
          label="Saldo supplier"
          value={
            supplierBalance?.ok &&
            typeof supplierBalance.balance === "number" &&
            Number.isSafeInteger(supplierBalance.balance) &&
            supplierBalance.balance >= 0
              ? formatIDR(supplierBalance.balance)
              : supplierBalance
                ? "Tidak tersedia"
                : "Belum didukung"
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <AdminPanel title="Status pesanan hari ini">
          {summary.length === 0 ? (
            <p className="rounded border border-line p-4 text-sm text-muted">
              Belum ada pesanan hari ini. Pesanan baru akan muncul setelah
              pelanggan memulai checkout.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {statusOrder.map((status) => (
                <li
                  key={status}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <span className="text-sm">{ORDER_STATUS_LABELS[status]}</span>
                  <span className="font-semibold tabular-nums">
                    {counts.get(status) ?? 0}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>

        <AdminPanel title="Ringkasan penjualan per hari">
          {dailyTotals.size === 0 ? (
            <p className="rounded border border-line p-4 text-sm text-muted">
              Belum ada data pada rentang ini. Laporan akan terisi setelah ada
              pesanan.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th scope="col" className="pb-3 pr-4 font-medium">Tanggal</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Pesanan</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Sukses</th>
                    <th scope="col" className="pb-3 font-medium">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {[...dailyTotals.entries()]
                    .sort(([left], [right]) => right.localeCompare(left))
                    .map(([date, totals]) => (
                      <tr key={date}>
                        <th scope="row" className="py-3 pr-4 font-medium">{date}</th>
                        <td className="py-3 pr-4">{totals.orders}</td>
                        <td className="py-3 pr-4">{totals.successful}</td>
                        <td className="py-3">{formatIDR(totals.revenue)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminPanel>
      </div>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-4">
      <h2 className="text-sm font-medium text-muted">{label}</h2>
      <p className="mt-3 break-words text-xl font-bold tabular-nums sm:text-2xl">
        {value}
      </p>
    </section>
  );
}
