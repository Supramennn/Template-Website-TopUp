export const ORDER_STATUSES = [
  "AWAITING_PAYMENT",
  "PAID",
  "PROCESSING",
  "SUCCESS",
  "FAILED",
  "EXPIRED",
  "REFUND_PENDING",
  "REFUNDED",
  "REFUND_MANUAL",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface ProductSnapshot {
  productId: string;
  gameId: string;
  gameSlug: string;
  gameName: string;
  productName: string;
  sku: string;
  supplierSku: string | null;
  basePrice: number;
  sellPrice: number;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  idempotency_key: string;
  profile_id: string | null;
  product_id: string;
  product_snapshot: ProductSnapshot;
  target_data: Record<string, string>;
  subtotal: number;
  discount: number;
  fee: number;
  total: number;
  contact_phone: string;
  contact_email: string | null;
  status: OrderStatus;
  supplier_ref: string | null;
  supplier_status: string | null;
  supplier_sn: string | null;
  expires_at: string;
  needs_review: boolean;
  review_reason: string | null;
  created_at: string;
  updated_at: string;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: "Menunggu Pembayaran",
  PAID: "Dibayar",
  PROCESSING: "Diproses",
  SUCCESS: "Sukses",
  FAILED: "Gagal",
  EXPIRED: "Kedaluwarsa",
  REFUND_PENDING: "Refund Diproses",
  REFUNDED: "Dana Dikembalikan",
  REFUND_MANUAL: "Refund Manual",
};
