import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GameArtwork } from "@/components/game/GameCard";
import { GameCheckout } from "@/components/checkout/GameCheckout";
import { Alert } from "@/components/ui/Alert";
import {
  ChevronRightIcon,
  ClockIcon,
  ShieldIcon,
  ZapIcon,
} from "@/components/ui/icons";
import {
  getActiveGameSlugs,
  getGameDetail,
} from "@/lib/catalog";
import { getSiteSettings } from "@/lib/site-settings";

export const revalidate = 300;
export const dynamicParams = true;

interface GamePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getActiveGameSlugs();
}

export async function generateMetadata({
  params,
}: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getGameDetail(slug);

  if (!detail) {
    return { title: "Game tidak ditemukan" };
  }

  const description =
    detail.game.description ??
    `Top up ${detail.game.name} cepat dan otomatis 24 jam.`;

  return {
    title: `Top Up ${detail.game.name}`,
    description,
    alternates: { canonical: `/game/${detail.game.slug}` },
    openGraph: {
      type: "website",
      locale: "id_ID",
      title: `Top Up ${detail.game.name}`,
      description,
      url: `/game/${detail.game.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `Top Up ${detail.game.name}`,
      description,
    },
  };
}

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const detail = await getGameDetail(slug);

  if (!detail) notFound();

  const settings = await getSiteSettings();
  const { game, fields, products } = detail;

  return (
    <div className="pb-24 lg:pb-0">
      <div className="container-page pt-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted">
          <Link href="/" className="transition hover:text-neon">
            Beranda
          </Link>
          <ChevronRightIcon width={13} height={13} />
          <Link href="/#katalog" className="transition hover:text-neon">
            Katalog
          </Link>
          <ChevronRightIcon width={13} height={13} />
          <span className="text-ink" aria-current="page">
            {game.name}
          </span>
        </nav>
      </div>

      <section className="container-page pt-6">
        <div className="card-surface relative overflow-hidden p-5 sm:p-7">
          <div
            aria-hidden="true"
            className="absolute -right-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="size-24 shrink-0 overflow-hidden rounded-[var(--radius-card)] border border-line sm:size-28">
              <GameArtwork
                src={game.image_url}
                alt={game.name}
                className="size-full"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neon">
                {game.publisher ?? "Game digital"}
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl">{game.name}</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                {game.description ??
                  "Isi item game favoritmu dengan proses otomatis setelah pembayaran terverifikasi."}
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-3 gap-2 text-center sm:grid-cols-1 sm:text-left">
              <FeatureChip icon={ZapIcon} label="Proses instan" />
              <FeatureChip icon={ShieldIcon} label="Pembayaran aman" />
              <FeatureChip icon={ClockIcon} label="Buka 24 jam" />
            </div>
          </div>
        </div>
      </section>

      <section className="container-page mt-6">
        <GameCheckout
          game={game}
          fields={fields}
          products={products}
          paymentExpiryMinutes={settings.paymentExpiryMinutes}
        />
      </section>

      <section className="container-page mt-10 grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-5 sm:p-6">
          <h2 className="text-lg">Cara top up</h2>
          <ol className="mt-4 space-y-3">
            {[
              "Masukkan User ID / data akun sesuai game.",
              "Pilih nominal yang diinginkan.",
              "Isi nomor WhatsApp aktif untuk notifikasi.",
              "Bayar melalui QRIS, VA, atau e-wallet. Item diproses otomatis.",
            ].map((text, index) => (
              <li key={text} className="flex gap-3 text-sm text-muted">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/10 text-xs font-bold text-primary">
                  {index + 1}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="card-surface p-5 sm:p-6">
          <h2 className="text-lg">Perlu diperhatikan</h2>
          <div className="mt-4 space-y-3">
            <Alert tone="warning">
              Pastikan data akun benar. Item yang sudah terkirim tidak dapat
              ditarik kembali.
            </Alert>
            <Alert tone="info">
              Pesanan yang belum dibayar akan kedaluwarsa otomatis dalam{" "}
              {settings.paymentExpiryMinutes} menit.
            </Alert>
            <Alert tone="success">
              Jika top up gagal setelah pembayaran, dana masuk antrean refund.
              Status dapat dicek melalui halaman pesanan.
            </Alert>
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureChip({
  icon: Icon,
  label,
}: {
  icon: typeof ZapIcon;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-[var(--radius-control)] border border-line bg-surface-2/70 px-2 py-2 text-[10px] text-muted sm:flex-row sm:gap-2 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0.5 sm:text-xs">
      <Icon width={14} height={14} className="text-neon" />
      <span>{label}</span>
    </div>
  );
}
