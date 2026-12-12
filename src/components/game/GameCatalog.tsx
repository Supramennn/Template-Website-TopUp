"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import type { Game } from "@/lib/catalog/types";

import { GameCard } from "@/components/game/GameCard";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";

export function GameCatalog({ games }: { games: Game[] }) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQuery);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();

    if (!needle) return games;

    return games.filter(
      (game) =>
        game.name.toLowerCase().includes(needle) ||
        (game.publisher ?? "").toLowerCase().includes(needle),
    );
  }, [deferredQuery, games]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neon">
            Katalog
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl">Pilih game favoritmu</h2>
          <p className="mt-2 text-sm text-muted">
            Harga yang tampil adalah harga final. Pilih nominal dan bayar dengan
            QRIS, VA, atau e-wallet.
          </p>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <label htmlFor="catalog-search" className="sr-only">
            Cari game
          </label>
          <SearchIcon
            width={18}
            height={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama game..."
            maxLength={60}
            className="min-h-11 w-full rounded-[var(--radius-pill)] border border-line bg-surface-2 py-2 pl-10 pr-10 text-sm text-ink outline-none transition focus:border-[var(--neon)]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink"
              aria-label="Hapus pencarian"
            >
              <CloseIcon width={16} height={16} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-xs text-muted" role="status" aria-live="polite">
          {filtered.length} game ditemukan
        </p>
      </div>

      {games.length === 0 ? (
        <div className="card-surface mt-4 px-5 py-10 text-center">
          <p className="font-display text-lg text-ink">Katalog sedang disiapkan</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Game akan muncul di sini setelah admin menambahkan katalog. Silakan
            kembali lagi nanti.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-surface mt-4 px-5 py-10 text-center">
          <p className="font-display text-lg text-ink">Game tidak ditemukan</p>
          <p className="mt-2 text-sm text-muted">
            Coba kata kunci lain, misalnya “Mobile Legends” atau “Free Fire”.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
