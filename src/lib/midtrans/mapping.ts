export type MidtransOrderEffect =
  | "paid"
  | "expired"
  | "pending"
  | "review"
  | "ignore";

/**
 * Terjemahkan status transaksi Midtrans menjadi aksi untuk order.
 * Nilai mengikuti dokumentasi Midtrans (settlement, capture, expire, dst).
 */
export function getMidtransOrderEffect({
  transactionStatus,
  fraudStatus,
}: {
  transactionStatus: string;
  fraudStatus?: string;
}): MidtransOrderEffect {
  switch (transactionStatus) {
    case "settlement":
      return "paid";
    case "capture":
      if (fraudStatus === "accept") return "paid";
      return "review";
    case "pending":
    case "authorize":
      return "pending";
    case "failure":
      // Percobaan pembayaran gagal; order masih bisa dibayar dengan metode lain.
      return "pending";
    case "expire":
    case "cancel":
    case "deny":
      return "expired";
    case "refund":
    case "partial_refund":
      return "ignore";
    case "chargeback":
    case "partial_chargeback":
      return "review";
    default:
      return "ignore";
  }
}

/**
 * Midtrans mengirim nominal sebagai string desimal ("22000.00").
 * Kembalikan null jika tidak bisa diparse agar bisa ditolak, bukan dibulatkan.
 */
export function parseMidtransAmount(value: string | number): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 0 ? value : null;
  }

  const trimmed = value.trim();

  // Midtrans mengirim nominal rupiah dengan dua desimal nol ("22000.00").
  if (!/^\d+(\.00)?$/.test(trimmed)) return null;

  const parsed = Number.parseFloat(trimmed);

  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

export function isPaidMidtransStatus({
  transactionStatus,
  fraudStatus,
}: {
  transactionStatus: string;
  fraudStatus?: string;
}) {
  return getMidtransOrderEffect({ transactionStatus, fraudStatus }) === "paid";
}
