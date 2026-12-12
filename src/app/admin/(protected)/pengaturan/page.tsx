import {
  AdminField,
  AdminHeading,
  AdminNotice,
  AdminPanel,
  AdminTextarea,
} from "@/components/admin/AdminUi";
import { Button } from "@/components/ui/Button";
import { updateSiteSettings } from "@/app/admin/actions";
import { getSiteSettings } from "@/lib/site-settings";
import { ALLOWED_PAYMENT_METHODS } from "@/config/site.config";

const paymentLabels: Record<string, string> = {
  other_qris: "QRIS",
  bca_va: "BCA Virtual Account",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  cimb_va: "CIMB Virtual Account",
  echannel: "Mandiri Bill Payment",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  dana: "DANA",
};

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; result?: string }>;
}) {
  const [settings, query] = await Promise.all([
    getSiteSettings(),
    searchParams,
  ]);
  const enabled = new Set(settings.enabledPayments);

  return (
    <>
      <AdminHeading
        title="Pengaturan toko"
        description="Perubahan branding diterapkan pada storefront. Metode pembayaran dibatasi ke metode yang didukung oleh Midtrans."
      />
      <AdminNotice error={query.error} result={query.result} />

      <AdminPanel title="White-label dan operasional">
        <form action={updateSiteSettings} className="space-y-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Nama toko" name="store_name" defaultValue={settings.name} required />
            <AdminField label="Tagline" name="tagline" defaultValue={settings.tagline} required />
            <AdminField label="URL logo" name="logo_url" defaultValue={settings.logoUrl} hint="Gunakan path lokal seperti /brand/logo.svg atau URL HTTPS." />
            <AdminField label="Warna utama" name="primary_color" defaultValue={settings.primaryColor} required />
            <AdminField label="Warna neon" name="neon_color" defaultValue={settings.neonColor} required />
            <AdminField label="WhatsApp toko (format internasional)" name="contact_whatsapp" defaultValue={settings.contactWhatsapp} required />
            <AdminField label="Email toko" name="contact_email" type="email" defaultValue={settings.contactEmail} required />
            <AdminField label="Alamat" name="contact_address" defaultValue={settings.contactAddress} />
            <AdminField
              label="Batas waktu pembayaran (menit)"
              name="payment_expiry_minutes"
              type="number"
              min={5}
              max={1440}
              defaultValue={settings.paymentExpiryMinutes}
              required
            />
            <AdminField
              label="Batas supplier pending (menit)"
              name="supplier_pending_minutes"
              type="number"
              min={5}
              max={1440}
              defaultValue={settings.supplierPendingMinutes}
              required
            />
          </div>
          <AdminTextarea
            label="Deskripsi toko"
            name="description"
            rows={3}
            defaultValue={settings.description}
            required
          />

          <fieldset>
            <legend className="mb-3 text-sm font-semibold">Metode pembayaran aktif</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ALLOWED_PAYMENT_METHODS.map((method) => (
                <label
                  key={method}
                  htmlFor={`payment-${method}`}
                  className="flex min-h-11 items-center gap-3 rounded border border-line bg-surface-2 px-3 text-sm"
                >
                  <input
                    id={`payment-${method}`}
                    type="checkbox"
                    name="enabled_payments"
                    value={method}
                    defaultChecked={enabled.has(method)}
                    className="size-4 accent-[var(--primary)]"
                  />
                  {paymentLabels[method]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="border-t border-line pt-5">
            <Button type="submit">Simpan pengaturan</Button>
          </div>
        </form>
      </AdminPanel>
    </>
  );
}
