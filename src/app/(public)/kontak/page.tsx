import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { WhatsappIcon } from "@/components/ui/icons";
import { whatsappLink } from "@/lib/format";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Hubungi admin top up melalui WhatsApp atau email.",
};

export default async function ContactPage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageHeader
        eyebrow="Bantuan"
        title="Hubungi kami"
        description="Tim admin siap membantu pertanyaan seputar pesanan, pembayaran, dan refund."
      />

      <div className="container-page py-10 sm:py-14">
        <div className="grid max-w-4xl gap-4 sm:grid-cols-2">
          <div className="card-surface p-6">
            <h2 className="text-lg">WhatsApp</h2>
            <p className="mt-2 text-sm text-muted">
              Kanal tercepat untuk bantuan pesanan. Sertakan kode pesanan agar
              admin dapat memeriksa transaksi.
            </p>
            <p className="mt-3 font-display text-lg text-ink">
              +{settings.contactWhatsapp}
            </p>
            <ButtonLink
              href={whatsappLink(
                settings.contactWhatsapp,
                `Halo ${settings.name}, saya butuh bantuan.`,
              )}
              className="mt-4"
            >
              <WhatsappIcon width={18} height={18} />
              Chat WhatsApp
            </ButtonLink>
          </div>

          <div className="card-surface p-6">
            <h2 className="text-lg">Email</h2>
            <p className="mt-2 text-sm text-muted">
              Untuk pertanyaan non-urgent, kerja sama, atau permintaan terkait
              data pribadi.
            </p>
            <a
              href={`mailto:${settings.contactEmail}`}
              className="mt-3 inline-flex min-h-11 items-center break-all text-sm font-semibold text-neon hover:underline"
            >
              {settings.contactEmail}
            </a>
            <p className="mt-4 text-sm text-muted">
              Alamat: {settings.contactAddress}
            </p>
          </div>
        </div>

        <div className="card-surface mt-4 max-w-4xl p-6">
          <h2 className="text-lg">Jam operasional</h2>
          <p className="mt-2 text-sm text-muted">
            Pesanan diproses otomatis 24 jam. Balasan admin manual mengikuti jam
            operasional, umumnya 08.00–22.00 WIB.
          </p>
        </div>
      </div>
    </>
  );
}
