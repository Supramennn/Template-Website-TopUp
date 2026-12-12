/* eslint-disable @next/next/no-img-element -- gambar game berasal dari konfigurasi admin */
import Link from "next/link";

import type { Game } from "@/lib/catalog/types";

import { GamepadIcon } from "@/components/ui/icons";

export function GameArtwork({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        className={`grid place-items-center bg-gradient-to-br from-surface-2 to-surface text-muted ${className ?? ""}`}
        aria-label={alt}
      >
        <GamepadIcon width={32} height={32} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={256}
      height={256}
      loading="lazy"
      className={`object-cover ${className ?? ""}`}
    />
  );
}

export function GameCard({ game }: { game: Game }) {
  return (
    <Link
      href={`/game/${game.slug}`}
      className="group block min-w-0 rounded-[var(--radius-card)] focus-visible:outline-none"
    >
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface-2 transition duration-200 group-hover:border-[var(--border-strong)] group-hover:shadow-[0_0_18px_color-mix(in_srgb,var(--neon)_25%,transparent)] group-focus-visible:border-[var(--neon)]">
        <GameArtwork
          src={game.image_url}
          alt={game.name}
          className="size-full transition duration-300 group-hover:scale-[1.04]"
        />
        <span className="absolute inset-x-2 bottom-2 hidden rounded-[var(--radius-control)] bg-bg/80 px-2 py-1 text-center text-[11px] font-semibold text-neon backdrop-blur sm:block">
          Top Up
        </span>
      </div>
      <h3 className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-ink transition group-hover:text-neon sm:text-sm">
        {game.name}
      </h3>
      <p className="mt-0.5 truncate text-[11px] text-muted">
        {game.publisher ?? "Game digital"}
      </p>
    </Link>
  );
}
