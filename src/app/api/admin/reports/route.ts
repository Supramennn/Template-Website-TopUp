import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminIdentity } from "@/lib/admin/auth";
import { getAdminSalesReport } from "@/lib/admin/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  });

function csvCell(value: string | number) {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const identity = await getAdminIdentity();
  if (!identity) {
    return NextResponse.json(
      { error: "Akses admin diperlukan." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const url = new URL(request.url);
  const parsedFrom = dateSchema.safeParse(url.searchParams.get("from"));
  const parsedTo = dateSchema.safeParse(url.searchParams.get("to"));
  if (!parsedFrom.success || !parsedTo.success) {
    return NextResponse.json(
      { error: "Periode laporan tidak valid." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const from = parsedFrom.data;
  const to = parsedTo.data;
  const duration =
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
    86_400_000;

  if (duration < 0 || duration > 91) {
    return NextResponse.json(
      { error: "Rentang laporan maksimal 92 hari." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rows = await getAdminSalesReport(from, to);
  const header = [
    "Tanggal WIB",
    "Game",
    "Jumlah Pesanan",
    "Pesanan Sukses",
    "Omzet Rupiah",
    "Laba Kotor Rupiah",
  ];
  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((row) =>
      [
        row.report_date,
        row.game_name,
        Number(row.order_count),
        Number(row.successful_orders),
        Number(row.revenue),
        Number(row.gross_profit),
      ]
        .map(csvCell)
        .join(","),
    ),
  ];

  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="laporan-${from}-${to}.csv"`,
      "Content-Type": "text/csv; charset=utf-8",
    },
  });
}
