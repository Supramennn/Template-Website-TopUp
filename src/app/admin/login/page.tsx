import type { Metadata } from "next";
import Link from "next/link";

import { AdminField, AdminNotice, AdminPanel } from "@/components/admin/AdminUi";
import { Button } from "@/components/ui/Button";
import { adminLogin } from "./actions";

export const metadata: Metadata = {
  title: "Masuk Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="container-page flex min-h-dvh items-center justify-center py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 inline-block text-sm text-muted hover:text-ink">
          Kembali ke toko
        </Link>
        <h1 className="sr-only">Masuk ke panel admin</h1>
        <AdminPanel title="Masuk ke panel" className="p-6 sm:p-8">
          <p className="mb-6 text-sm text-muted">
            Gunakan akun admin yang dibuat melalui Supabase Auth.
          </p>
          <AdminNotice error={error} />
          <form action={adminLogin} className="space-y-5">
            <AdminField
              label="Email"
              name="email"
              type="email"
              required
              autoComplete="username"
            />
            <AdminField
              label="Kata sandi"
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
            <Button type="submit" className="w-full">
              Masuk
            </Button>
          </form>
        </AdminPanel>
      </div>
    </main>
  );
}
