/* eslint-disable @next/next/no-img-element -- logo white-label dapat berupa URL eksternal */
import Link from "next/link";

import type { SiteConfig } from "@/config/site.config";

import { MenuIcon, SearchIcon } from "@/components/ui/icons";

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/#katalog", label: "Game" },
  { href: "/faq", label: "FAQ" },
  { href: "/kontak", label: "Kontak" },
];

function Logo({ settings }: { settings: SiteConfig }) {
  return (
    <Link
      href="/"
      className="flex min-h-11 items-center gap-2"
      aria-label={`${settings.name} — beranda`}
    >
      <img
        src={settings.logoUrl}
        alt=""
        width={120}
        height={40}
        className="h-8 w-auto"
      />
      <span className="sr-only">{settings.name}</span>
    </Link>
  );
}

function SearchForm({ className }: { className?: string }) {
  return (
    <form
      action="/#katalog"
      method="get"
      role="search"
      className={`relative ${className ?? ""}`}
    >
      <label htmlFor="header-search" className="sr-only">
        Cari game
      </label>
      <SearchIcon
        width={18}
        height={18}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        id="header-search"
        name="q"
        type="search"
        placeholder="Cari game..."
        maxLength={60}
        className="min-h-11 w-full rounded-[var(--radius-pill)] border border-line bg-surface-2 py-2 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-[var(--neon)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--neon)_25%,transparent)]"
      />
    </form>
  );
}

export function SiteHeader({ settings }: { settings: SiteConfig }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center gap-4">
        <Logo settings={settings} />

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] px-3 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <SearchForm className="ml-auto hidden w-56 lg:block" />

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/faq"
            className="hidden min-h-11 items-center rounded-[var(--radius-control)] border border-line px-4 text-sm font-semibold text-ink transition hover:border-[var(--neon)] hover:bg-surface-2 sm:inline-flex"
          >
            Cara Order
          </Link>

          <details className="relative md:hidden">
            <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-[var(--radius-control)] border border-line bg-surface-2 text-ink [&::-webkit-details-marker]:hidden">
              <MenuIcon />
              <span className="sr-only">Buka menu</span>
            </summary>
            <div className="absolute right-0 mt-2 w-64 rounded-[var(--radius-card)] border border-line bg-surface p-3 shadow-2xl">
              <SearchForm className="mb-2" />
              <nav aria-label="Navigasi mobile" className="grid gap-1">
                {navigation.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex min-h-11 items-center rounded-[var(--radius-control)] px-3 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-ink"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
