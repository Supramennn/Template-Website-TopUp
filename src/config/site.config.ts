export type PaymentMethod =
  | "other_qris"
  | "bca_va"
  | "bni_va"
  | "bri_va"
  | "permata_va"
  | "cimb_va"
  | "echannel"
  | "gopay"
  | "shopeepay"
  | "dana";

export interface SiteConfig {
  name: string;
  tagline: string;
  description: string;
  logoUrl: string;
  primaryColor: string;
  neonColor: string;
  contactWhatsapp: string;
  contactEmail: string;
  contactAddress: string;
  paymentExpiryMinutes: number;
  supplierPendingMinutes: number;
  enabledPayments: PaymentMethod[];
}

/**
 * Default white-label. Nilai ini bisa ditimpa dari tabel `site_settings`
 * tanpa mengubah komponen.
 */
export const siteConfig: SiteConfig = {
  name: "Nexus Top Up",
  tagline: "Top up game cepat, aman, dan otomatis 24 jam.",
  description:
    "Top up diamond, UC, dan voucher game favoritmu. Pembayaran QRIS, VA, dan e-wallet dengan proses otomatis.",
  logoUrl: "/brand/logo.svg",
  primaryColor: "#00A3FF",
  neonColor: "#22D3FF",
  // TODO(konfirmasi): ganti dengan nomor WhatsApp resmi klien.
  contactWhatsapp: "6281234567890",
  contactEmail: "halo@nexustopup.id",
  contactAddress: "Jakarta, Indonesia",
  // TODO(konfirmasi): batas waktu bayar final.
  paymentExpiryMinutes: 30,
  // TODO(konfirmasi): batas supplier pending sebelum masuk tinjauan admin.
  supplierPendingMinutes: 30,
  enabledPayments: [
    "other_qris",
    "bca_va",
    "bni_va",
    "bri_va",
    "permata_va",
    "gopay",
    "shopeepay",
  ],
};

export const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = [
  "other_qris",
  "bca_va",
  "bni_va",
  "bri_va",
  "permata_va",
  "cimb_va",
  "echannel",
  "gopay",
  "shopeepay",
  "dana",
];
