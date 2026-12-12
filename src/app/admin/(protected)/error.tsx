"use client";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="container-page py-16">
      <div
        role="alert"
        className="mx-auto max-w-xl rounded-[var(--radius-panel)] border border-danger/50 bg-surface p-6"
      >
        <h1 className="text-xl font-bold">Data admin gagal dimuat</h1>
        <p className="mt-2 text-sm text-muted">
          Periksa koneksi database, lalu coba muat ulang. Tidak ada perubahan
          yang dianggap berhasil.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 min-h-11 rounded-[var(--radius-control)] bg-primary px-4 font-semibold text-[var(--primary-contrast)]"
        >
          Coba lagi
        </button>
      </div>
    </main>
  );
}
