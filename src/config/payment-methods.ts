import type { PaymentMethod } from "@/config/site.config";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  other_qris: "QRIS",
  bca_va: "BCA Virtual Account",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  cimb_va: "CIMB Virtual Account",
  echannel: "Mandiri Bill",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  dana: "DANA",
};
