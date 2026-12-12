import { Suspense } from "react";

import { GameCatalog } from "@/components/game/GameCatalog";
import { ButtonLink } from "@/components/ui/Button";
import {
  ClockIcon,
  GamepadIcon,
  SearchIcon,
  ShieldIcon,
  SparkIcon,
  ZapIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { getActiveGames } from "@/lib/catalog";
import { getSiteSettings } from "@/lib/site-settings";

const features = [
  {
    icon: ZapIcon,
    title: "Proses otomatis",
    description:
      "Setelah pembayaran terverifikasi, pesanan langsung diteruskan ke supplier tanpa menunggu admin.",
  },
  {
    icon: ShieldIcon,
    title: "Pembayaran aman",
    description:
      "Transaksi diverifikasi melalui Midtrans dengan pencocokan nominal di server.",
  },
  {
    icon: ClockIcon,
    title: "Layanan 24 jam",
    description:
      "Top up kapan saja. Status pesanan selalu bisa dicek dan notifikasi dikirim via WhatsApp.",
  },
];

export default async function HomePage() {
  const [settings, games] = await Promise.all([
    getSiteSettings(),
    getActiveGames(),
  ]);

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="checker-grid absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="container-page relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
          <div className="space-y-6">
            <p className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)] bg-primary/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-neon">
              <SparkIcon width={14} height={14} />
              Otomatis · Aman · 24 jam
            </p>

            <h1 className="max-w-2xl text-4xl leading-tight sm:text-5xl lg:text-6xl">
              Top up game favoritmu,{" "}
              <span className="text-gradient">tanpa ribet.</span>
            </h1>

            <p className="max-w-xl text-base text-muted sm:text-lg">
              {settings.tagline} Pilih game, isi data akun, bayar dengan QRIS,
              VA, atau e-wallet. Item langsung diproses otomatis.
            </p>

            <form
              action="/#katalog"
              method="get"
              role="search"
              className="relative max-w-xl"
            >
              <label htmlFor="hero-search" className="sr-only">
                Cari game
              </label>
              <SearchIcon
                width={20}
                height={20}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id="hero-search"
                name="q"
                type="search"
                maxLength={60}
                placeholder="Cari Mobile Legends, Free Fire, PUBG..."
                className="min-h-13 w-full rounded-[var(--radius-pill)] border border-line bg-surface/90 py-3 pl-12 pr-32 text-sm text-ink shadow-xl outline-none transition focus:border-[var(--neon)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--neon)_25%,transparent)] sm:text-base"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 min-h-10 -translate-y-1/2 rounded-[var(--radius-pill)] bg-primary px-5 text-sm font-semibold text-[var(--primary-contrast)] transition hover:brightness-110"
              >
                Cari
              </button>
            </form>

            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/#katalog" size="lg">
                <GamepadIcon width={18} height={18} />
                Lihat Katalog
              </ButtonLink>
              <ButtonLink href="/faq" variant="ghost" size="lg">
                Cara Order
              </ButtonLink>
            </div>
          </div>

          <div className="relative hidden lg:block" aria-hidden="true">
            <div className="absolute -inset-6 rounded-full bg-primary/20 blur-3xl" />
            <div className="card-surface relative space-y-5 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted">
                    Pesanan contoh
                  </p>
                  <p className="font-display text-lg font-semibold text-ink">
                    TRX-8KQ2M4R7T2WX9
                  </p>
                </div>
                <span className="rounded-[var(--radius-pill)] border border-success/40 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                  Sukses
                </span>
              </div>

              <div className="space-y-2 rounded-[var(--radius-control)] border border-line bg-surface-2/70 p-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Game</span>
                  <span className="font-medium text-ink">Mobile Legends</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Item</span>
                  <span className="font-medium text-ink">86 Diamond</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Total</span>
                  <span className="font-semibold text-neon">Rp 22.000</span>
                </div>
              </div>

              <div className="space-y-3">
                {["Pembayaran terverifikasi", "Diteruskan ke supplier", "Item masuk ke akun"].map(
                  (step, index) => (
                    <div key={step} className="flex items-center gap-3 text-sm">
                      <span className="grid size-6 place-items-center rounded-full border border-primary/40 bg-primary/10 text-xs font-bold text-primary">
                        {index + 1}
                      </span>
                      <span className="text-muted">{step}</span>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="katalog" className="container-page scroll-mt-20 py-14 sm:py-16">
        <Suspense
          fallback={
            <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index}>
                  <Skeleton className="aspect-square" label="Memuat katalog" />
                  <Skeleton className="mt-2 h-4 w-3/4 rounded" />
                </div>
              ))}
            </div>
          }
        >
          <GameCatalog games={games} />
        </Suspense>
      </section>

      <section className="container-page py-14 sm:py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="card-surface p-6">
                <span className="grid size-11 place-items-center rounded-[var(--radius-control)] border border-primary/30 bg-primary/10 text-neon">
                  <Icon />
                </span>
                <h3 className="mt-4 text-lg">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted">{feature.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="container-page pb-6">
        <div className="card-surface flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl sm:text-2xl">Butuh bantuan sebelum top up?</h2>
            <p className="mt-2 text-sm text-muted">
              Hubungi {settings.name} melalui WhatsApp. Kami siap membantu.
            </p>
          </div>
          <ButtonLink
            href={`https://wa.me/${settings.contactWhatsapp}`}
            variant="subtle"
            size="lg"
          >
            Hubungi Admin
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
