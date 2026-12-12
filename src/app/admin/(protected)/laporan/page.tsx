import Link from "next/link";
import { z } from "zod";

import {
  AdminField,
  AdminHeading,
  AdminNotice,
  AdminPanel,
} from "@/components/admin/AdminUi";
import { Button } from "@/components/ui/Button";
import {
  getAdminSalesReport,
  getJakartaDate,
  shiftDate,
} from "@/lib/admin/reports";
import { formatIDR } from "@/lib/format";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  });

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const query = await searchParams;
  const today = getJakartaDate();
  const from = query.from ?? shiftDate(today, -29);
  const to = query.to ?? today;
  const parsedFrom = dateSchema.safeParse(from);
  const parsedTo = dateSchema.safeParse(to);
  const duration =
    parsedFrom.success && parsedTo.success
      ? (Date.parse(`${parsedTo.data}T00:00:00Z`) -
          Date.parse(`${parsedFrom.data}T00:00:00Z`)) /
        86_400_000
      : -1;
  const validRange = duration >= 0 && duration <= 91;
  const report = validRange
    ? await getAdminSalesReport(from, to)
    : [];
  const games = new Map<
    string,
    { orders: number; successful: number; revenue: number; profit: number }
  >();

  for (const row of report) {
    const current = games.get(row.game_name) ?? {
      orders: 0,
      successful: 0,
      revenue: 0,
      profit: 0,
    };
    current.orders += Number(row.order_count);
    current.successful += Number(row.successful_orders);
    current.revenue += Number(row.revenue);
    current.profit += Number(row.gross_profit);
    games.set(row.game_name, current);
  }

  const totals = [...games.values()].reduce(
    (total, row) => ({
      orders: total.orders + row.orders,
      successful: total.successful + row.successful,
      revenue: total.revenue + row.revenue,
      profit: total.profit + row.profit,
    }),
    { orders: 0, successful: 0, revenue: 0, profit: 0 },
  );
  const exportHref = `/api/admin/reports?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  return (
    <>
      <AdminHeading
        title="Laporan penjualan"
        description="Omzet dan laba kotor dihitung dari transaksi berstatus sukses. Rentang laporan dibatasi hingga 92 hari."
        action={
          validRange ? (
            <ButtonLink href={exportHref}>Unduh CSV</ButtonLink>
          ) : null
        }
      />
      {!validRange ? <AdminNotice error="invalid_range" /> : null}

      <AdminPanel title="Periode laporan" className="mb-6">
        <form action="/admin/laporan" method="get" className="grid gap-4 sm:grid-cols-3">
          <AdminField
            id="report-from"
            label="Dari tanggal"
            name="from"
            type="date"
            defaultValue={from}
            required
          />
          <AdminField
            id="report-to"
            label="Sampai tanggal"
            name="to"
            type="date"
            defaultValue={to}
            required
          />
          <div className="flex items-end">
            <Button type="submit" variant="ghost">Tampilkan laporan</Button>
          </div>
        </form>
      </AdminPanel>

      {validRange && report.length === 0 ? (
        <p className="rounded-[var(--radius-panel)] border border-line bg-surface p-5 text-sm text-muted">
          Belum ada transaksi pada periode {from} sampai {to}.
        </p>
      ) : null}

      {validRange && report.length > 0 ? (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Pesanan" value={String(totals.orders)} />
            <Metric label="Pesanan sukses" value={String(totals.successful)} />
            <Metric label="Omzet" value={formatIDR(totals.revenue)} />
            <Metric label="Laba kotor" value={formatIDR(totals.profit)} />
          </div>
          <AdminPanel title="Rincian per game">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th scope="col" className="pb-3 pr-4 font-medium">Game</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Pesanan</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Sukses</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Omzet</th>
                    <th scope="col" className="pb-3 font-medium">Laba kotor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {[...games.entries()]
                    .sort(([left], [right]) => left.localeCompare(right, "id"))
                    .map(([name, row]) => (
                      <tr key={name}>
                        <th scope="row" className="py-3 pr-4 font-medium">{name}</th>
                        <td className="py-3 pr-4">{row.orders}</td>
                        <td className="py-3 pr-4">{row.successful}</td>
                        <td className="py-3 pr-4">{formatIDR(row.revenue)}</td>
                        <td className="py-3">{formatIDR(row.profit)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </AdminPanel>
          <AdminPanel title="Rincian per tanggal" className="mt-6">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th scope="col" className="pb-3 pr-4 font-medium">Tanggal (WIB)</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Game</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Pesanan</th>
                    <th scope="col" className="pb-3 pr-4 font-medium">Sukses</th>
                    <th scope="col" className="pb-3 font-medium">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {report.map((row) => (
                    <tr key={`${row.report_date}-${row.game_name}`}>
                      <th scope="row" className="py-3 pr-4 font-medium">{row.report_date}</th>
                      <td className="py-3 pr-4">{row.game_name}</td>
                      <td className="py-3 pr-4">{Number(row.order_count)}</td>
                      <td className="py-3 pr-4">{Number(row.successful_orders)}</td>
                      <td className="py-3">{formatIDR(Number(row.revenue))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminPanel>
        </>
      ) : null}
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

function ButtonLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 text-sm font-semibold text-[var(--primary-contrast)] hover:brightness-110"
    >
      {children}
    </Link>
  );
}
