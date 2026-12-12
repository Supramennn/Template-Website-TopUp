import Link from "next/link";
import type { ReactNode } from "react";

import { adminLogout } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";

const navigation = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/transaksi", label: "Transaksi" },
  { href: "/admin/game", label: "Game" },
  { href: "/admin/produk", label: "Produk" },
  { href: "/admin/laporan", label: "Laporan" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
];

export function AdminLayout({
  children,
  email,
}: {
  children: ReactNode;
  email: string | null;
}) {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-4">
          <Link href="/admin" className="font-display text-lg font-bold">
            Panel <span className="text-neon">Admin</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-56 truncate text-sm text-muted sm:inline">
              {email ?? "Admin"}
            </span>
            <form action={adminLogout}>
              <Button type="submit" variant="ghost" size="sm">
                Keluar
              </Button>
            </form>
          </div>
          <nav
            aria-label="Navigasi admin"
            className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap"
          >
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-11 items-center rounded-[var(--radius-control)] border border-line px-3 text-sm text-muted transition hover:border-[var(--neon)] hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="container-page py-8 sm:py-10">{children}</main>
    </div>
  );
}
