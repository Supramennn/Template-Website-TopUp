import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ReceiptIcon, SearchIcon } from "@/components/ui/icons";
import { ORDER_CODE_REGEX } from "@/lib/validation/order-code";

export const metadata: Metadata = {
  title: "Cek Pesanan",
  description:
    "Masukkan kode pesanan untuk melihat status top up secara real-time.",
};

export default async function CheckOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ kode?: string | string[] }>;
}) {
  const { kode } = await searchParams;
  const rawCode = Array.isArray(kode) ? kode[0] : kode;
  const normalized = (rawCode ?? "").trim().toUpperCase();

  if (normalized && ORDER_CODE_REGEX.test(normalized)) {
    redirect(`/pesanan/${normalized}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Lacak pesanan"
        title="Cek status pesanan"
        description="Masukkan kode pesanan yang tampil setelah checkout, misalnya TRX-XXXXXXXXXXXXXX."
      />

      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-lg">
          <div className="card-surface p-5 sm:p-6">
            <form action="/cek-pesanan" method="get" className="space-y-4">
              <div>
                <label
                  htmlFor="order-code"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Kode pesanan
                </label>
                <div className="relative">
                  <ReceiptIcon
                    width={18}
                    height={18}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="order-code"
                    name="kode"
                    type="text"
                    required
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={50}
                    placeholder="TRX-XXXXXXXXXXXXXX"
                    defaultValue={rawCode ?? ""}
                    className="min-h-12 w-full rounded-[var(--radius-control)] border border-line bg-surface-2 py-2 pl-10 pr-3 font-mono text-sm uppercase text-ink outline-none transition focus:border-[var(--neon)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--neon)_20%,transparent)]"
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  Kode pesanan juga dikirim ke WhatsApp kamu setelah checkout.
                </p>
              </div>

              {normalized && !ORDER_CODE_REGEX.test(normalized) ? (
                <Alert tone="danger">
                  Format kode pesanan tidak valid. Contoh: TRX-8KQ2M4R7T2WX9.
                </Alert>
              ) : null}

              <Button type="submit" className="w-full">
                <SearchIcon width={18} height={18} />
                Cek Status
              </Button>
            </form>
          </div>

          <p className="mt-5 text-center text-xs text-muted">
            Belum punya kode pesanan?{" "}
            <Link href="/#katalog" className="text-neon hover:underline">
              Mulai top up
            </Link>{" "}
            atau baca{" "}
            <Link href="/faq" className="text-neon hover:underline">
              FAQ
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
