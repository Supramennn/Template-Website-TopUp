/* eslint-disable @next/next/no-img-element -- logo white-label dapat berupa URL eksternal */
import Link from "next/link";

import type { SiteConfig } from "@/config/site.config";
import { whatsappLink } from "@/lib/format";

import { WhatsappIcon } from "@/components/ui/icons";

const staticLinks = [
  { href: "/faq", label: "FAQ" },
  { href: "/syarat", label: "Syarat & Ketentuan" },
  { href: "/privasi", label: "Kebijakan Privasi" },
  { href: "/kontak", label: "Kontak" },
];

export function SiteFooter({ settings }: { settings: SiteConfig }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-line bg-surface/40">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <img
            src={settings.logoUrl}
            alt={settings.name}
            width={120}
            height={40}
            className="h-8 w-auto"
          />
          <p className="max-w-xs text-sm text-muted">{settings.tagline}</p>
        </div>

        <div>
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
            Navigasi
          </h2>
          <ul className="mt-3 space-y-2">
            <li>
              <Link
                href="/"
                className="inline-flex min-h-8 items-center text-sm text-muted transition hover:text-neon"
              >
                Beranda
              </Link>
            </li>
            <li>
              <Link
                href="/#katalog"
                className="inline-flex min-h-8 items-center text-sm text-muted transition hover:text-neon"
              >
                Katalog Game
              </Link>
            </li>
            <li>
              <Link
                href="/cek-pesanan"
                className="inline-flex min-h-8 items-center text-sm text-muted transition hover:text-neon"
              >
                Cek Pesanan
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
            Informasi
          </h2>
          <ul className="mt-3 space-y-2">
            {staticLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-8 items-center text-sm text-muted transition hover:text-neon"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
            Butuh bantuan?
          </h2>
          <p className="mt-3 text-sm text-muted">
            Hubungi kami melalui WhatsApp. Tim kami siap membantu setiap hari.
          </p>
          <a
            href={whatsappLink(
              settings.contactWhatsapp,
              `Halo ${settings.name}, saya butuh bantuan.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] border border-success/40 bg-success/10 px-4 text-sm font-semibold text-success transition hover:bg-success/20"
          >
            <WhatsappIcon width={18} height={18} />
            Chat WhatsApp
          </a>
          <p className="mt-4 text-xs text-muted">{settings.contactEmail}</p>
          <p className="text-xs text-muted">{settings.contactAddress}</p>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.name}. Semua hak dilindungi.
          </p>
          <p>Pembayaran diproses aman oleh Midtrans.</p>
        </div>
      </div>
    </footer>
  );
}
