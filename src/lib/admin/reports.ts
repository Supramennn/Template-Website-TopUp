import "server-only";

import { getAdminClient } from "@/lib/supabase/admin";

export interface AdminOrderSummary {
  status: string;
  order_count: number;
}

export interface AdminSalesRow {
  report_date: string;
  game_name: string;
  order_count: number;
  successful_orders: number;
  revenue: number;
  gross_profit: number;
}

export async function getAdminOrderSummary(from: string, to: string) {
  const { data, error } = await getAdminClient().rpc("admin_order_summary", {
    p_from: from,
    p_to: to,
  });

  if (error) throw error;
  return (data ?? []) as AdminOrderSummary[];
}

export async function getAdminSalesReport(from: string, to: string) {
  const { data, error } = await getAdminClient().rpc("admin_sales_report", {
    p_from: from,
    p_to: to,
  });

  if (error) throw error;
  return (data ?? []) as AdminSalesRow[];
}

export function getJakartaDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function shiftDate(date: string, amount: number) {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + amount));
  return shifted.toISOString().slice(0, 10);
}
